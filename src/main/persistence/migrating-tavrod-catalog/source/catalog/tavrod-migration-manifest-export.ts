import { createHash, randomUUID } from 'node:crypto'

import {
  TAVROD_MIGRATION_MANIFEST_VERSION,
  parseTavrodMigrationManifest
} from '../../../../../shared/tavrod-migration/tavrod-migration-manifest-validation'

import type {
  TavrodMigrationCatalogPayload,
  TavrodMigrationManifest
} from '../../../../../shared/tavrod-migration/tavrod-migration-manifest'

import {
  TAVROD_MIGRATION_BLOB_KIND_CONTRACTS,
  type TavrodMigrationBlobDescriptor
} from '../../../../../shared/tavrod-migration/tavrod-migration-blob-transfer'

import {
  tavrodMigrationAutomationRunHistoryBlob,
  serializeTavrodMigrationAutomationRunHistory,
  withTavrodMigrationAutomationRunHistory
} from '../../../../../shared/tavrod-migration/tavrod-migration-automation-run-history'

import type { SshTarget } from '../../../../../shared/remote-runtime/ssh/ssh-types'
import type { Store } from '../../../loading-store/store'
import { collectTavrodMigrationSourceCatalog } from './tavrod-source-catalog'
import { computeTavrodMigrationManifestSha256 } from '../../../../tavrod/migration/tavrod-migration-manifest-digest'
import {
  IDENTITY_TAVROD_MIGRATION_PATH_REWRITER,
  rewriteTavrodMigrationPayloadPaths,
  type TavrodMigrationPathRewriter
} from '../../path-rewrite/tavrod-migration-path-rewrite'

import {
  TAVROD_MIGRATION_MANIFEST_TOO_LARGE,
  describeOversizedTavrodMigrationPayload,
  formatKib
} from '../../../../managed-server/migration/catalog/tavrod-migration-payload-capacity'

import { hasDormantState } from '../dormancy/tavrod-migration-dormant-state'

export type TavrodMigrationExportStore = Pick<
  Store,
  | 'collectTavrodMigrationSourceDormantState'
  | 'getFolderWorkspaces'
  | 'getProjectGroups'
  | 'getRepos'
> & {
  /** Groups the server's record wins for: still read for row ownership, never exported. */
  serverOwnedProjectGroupIds?: ReadonlySet<string>
}

export type TavrodMigrationManifestExportOptions = {
  migrationId?: string
  now?: () => Date
  destinationEnvironmentId?: string
  onlyCatalog?: TavrodMigrationCatalogIds
  /** Maps source paths to destination paths before signing; identity for an SSH host. */
  rewrite?: TavrodMigrationPathRewriter
  /** Re-export a journal written before run history moved out of the manifest, as it was signed. */
  inlineAutomationRuns?: boolean
}

export type TavrodMigrationExportedBlob = {
  descriptor: TavrodMigrationBlobDescriptor
  bytes: Buffer
}

export type TavrodMigrationManifestExport = {
  manifest: TavrodMigrationManifest
  /** The bytes of every blob the manifest names. */
  blobs: TavrodMigrationExportedBlob[]
}

export function createTavrodMigrationManifest(
  store: TavrodMigrationExportStore,
  target: SshTarget,
  options: TavrodMigrationManifestExportOptions = {}
): TavrodMigrationManifest {
  return exportTavrodMigrationManifest(store, target, options).manifest
}

export function exportTavrodMigrationManifest(
  store: TavrodMigrationExportStore,
  target: SshTarget,
  options: TavrodMigrationManifestExportOptions = {}
): TavrodMigrationManifestExport {
  const rewrite = options.rewrite ?? IDENTITY_TAVROD_MIGRATION_PATH_REWRITER
  const collected = restrictCatalog(
    collectTavrodMigrationSourceCatalog(store, target),
    options.onlyCatalog
  )
  const serverOwned = store.serverOwnedProjectGroupIds
  const sourcePayload = serverOwned
    ? {
        ...collected,
        projectGroups: collected.projectGroups.filter((group) => !serverOwned.has(group.id))
      }
    : collected
  const source = {
    sshTargetId: target.id,
    sshTargetGeneration: target.generation ?? null,
    targetLabel: target.label
  }
  const dormantState = store.collectTavrodMigrationSourceDormantState(
    source,
    sourcePayload,
    options.destinationEnvironmentId
  )
  // Select dormant state using source identities before rewriting destination paths.
  const rewritten = rewriteTavrodMigrationPayloadPaths(
    { ...sourcePayload, ...(hasDormantState(dormantState) ? { dormantState } : {}) },
    rewrite
  )
  const { payload, runHistory } = options.inlineAutomationRuns
    ? { payload: rewritten, runHistory: null }
    : moveAutomationRunsToBlob(rewritten)
  const unsigned = {
    version: TAVROD_MIGRATION_MANIFEST_VERSION,
    migrationId: options.migrationId ?? randomUUID(),
    createdAt: (options.now ?? (() => new Date()))().toISOString(),
    source,
    payload,
    ...(options.destinationEnvironmentId
      ? { destinationEnvironmentId: options.destinationEnvironmentId }
      : {})
  }
  try {
    // Sign what the journal and the host read back: the parsed form (the parser keeps only the fields
    // it knows) of the JSON (a value with toJSON serializes differently), never the live objects.
    const { manifestSha256: _unsigned, ...normalized } = parseTavrodMigrationManifest({
      ...JSON.parse(JSON.stringify(unsigned)),
      manifestSha256: UNSIGNED_DIGEST
    })
    if (runHistory) {
      // Refuse here what the destination's commit would refuse, while nothing is fenced.
      withTavrodMigrationAutomationRunHistory(normalized, runHistory.bytes.toString('utf8'))
    }
    return {
      manifest: { ...normalized, manifestSha256: computeTavrodMigrationManifestSha256(normalized) },
      blobs: runHistory ? [runHistory] : []
    }
  } catch (error) {
    if (error instanceof Error && error.message === TAVROD_MIGRATION_MANIFEST_TOO_LARGE) {
      throw new Error(describeOversizedTavrodMigrationPayload(payload))
    }
    throw error
  }
}

/** Run history scales with every run ever kept, so it travels beside the manifest, never in it. */
function moveAutomationRunsToBlob(payload: TavrodMigrationCatalogPayload): {
  payload: TavrodMigrationCatalogPayload
  runHistory: TavrodMigrationExportedBlob | null
} {
  if (!payload.dormantState?.automationRuns?.length) {
    return { payload, runHistory: null }
  }
  const { automationRuns, ...dormantState } = payload.dormantState
  // The JSON round trip matches what the manifest's own normalization keeps.
  const bytes = Buffer.from(
    serializeTavrodMigrationAutomationRunHistory(JSON.parse(JSON.stringify(automationRuns))),
    'utf8'
  )
  const maxBytes = TAVROD_MIGRATION_BLOB_KIND_CONTRACTS['automation-run-history'].maxBytes
  if (bytes.length > maxBytes) {
    throw new Error(
      `This SSH host's automation run history is too large to move to its Tavro server ` +
        `(${formatKib(bytes.length)}, limit ${formatKib(maxBytes)}). Delete automations you no ` +
        `longer need from this host's projects; their run history goes with them. Then reconnect. ` +
        `(tavrod_migration_automation_run_history_too_large)`
    )
  }
  const ref = { sha256: createHash('sha256').update(bytes).digest('hex'), byteLength: bytes.length }
  return {
    payload: {
      ...payload,
      dormantState: { ...dormantState, automationRunHistory: ref }
    },
    runHistory: { descriptor: tavrodMigrationAutomationRunHistoryBlob(ref), bytes }
  }
}

const UNSIGNED_DIGEST = '0'.repeat(64)

export type TavrodMigrationCatalogIds = {
  repositoryIds: ReadonlySet<string>
  folderWorkspaceIds: ReadonlySet<string>
  projectGroupIds: ReadonlySet<string>
}

export function tavrodMigrationCatalogIds(
  payloads: readonly TavrodMigrationCatalogPayload[]
): TavrodMigrationCatalogIds {
  return {
    repositoryIds: new Set(payloads.flatMap((p) => p.repositories.map((row) => row.id))),
    folderWorkspaceIds: new Set(payloads.flatMap((p) => p.folderWorkspaces.map((row) => row.id))),
    projectGroupIds: new Set(payloads.flatMap((p) => p.projectGroups.map((row) => row.id)))
  }
}

function restrictCatalog(
  payload: TavrodMigrationCatalogPayload,
  ids: TavrodMigrationCatalogIds | undefined
): TavrodMigrationCatalogPayload {
  if (!ids) {
    return payload
  }
  return {
    repositories: payload.repositories.filter((row) => ids.repositoryIds.has(row.id)),
    folderWorkspaces: payload.folderWorkspaces.filter((row) => ids.folderWorkspaceIds.has(row.id)),
    projectGroups: payload.projectGroups.filter((row) => ids.projectGroupIds.has(row.id))
  }
}
