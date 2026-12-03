/** Subtract earlier migrations' currently retained rows/state; export only additions. Never merge overlapping old source copies over server-owned state. */
import type {
  TavrodDeltaMovePreview,
  TavrodDeltaMoveRow
} from '../../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import type {
  TavrodMigrationCatalogPayload,
  TavrodMigrationManifest
} from '../../../../shared/tavrod-migration/tavrod-migration-manifest'
import {
  isRetainedTavrodMigrationSourceCutover,
  type TavrodMigrationSourceCutover
} from '../../../../shared/tavrod-migration/tavrod-migration-source-cutover'

import type { SshTarget } from '../../../../shared/remote-runtime/ssh/ssh-types'
import type { Store } from '../../../persistence/loading-store/store'
import { collectTavrodMigrationSourceCatalog } from '../../../persistence/migrating-tavrod-catalog/source/catalog/tavrod-source-catalog'
import { listTavrodMigrationCutoverChainForTarget } from '../../../persistence/migrating-tavrod-catalog/cutover-journals/tavrod-migration-cutover-journal'
import {
  createTavrodMigrationManifest,
  tavrodMigrationCatalogIds,
  type TavrodMigrationCatalogIds
} from '../../../persistence/migrating-tavrod-catalog/source/catalog/tavrod-migration-manifest-export'
import type { TavrodMigrationSnapshotSource } from '../transfers/tavrod-migration-snapshot-coordinator'
import { collectUntransferredDependentBlockers } from '../../../ssh/targets/ssh-target-tavrod-dependents'
import type { TavrodMigrationPreflightStore } from '../../../ssh/targets/ssh-target-tavrod-preflight'

export type TavrodDeltaSourceStore = TavrodMigrationPreflightStore & TavrodMigrationSnapshotSource

export function unfinishedTavrodDelta(
  chain: readonly TavrodMigrationSourceCutover[]
): TavrodMigrationSourceCutover | null {
  const head = chain.at(-1)
  return head?.supersedesMigrationId &&
    head.phase !== 'source-retired' &&
    !isRetainedTavrodMigrationSourceCutover(head)
    ? head
    : null
}

export function committedTavrodMigrationChain(
  chain: readonly TavrodMigrationSourceCutover[]
): TavrodMigrationSourceCutover[] {
  return (unfinishedTavrodDelta(chain) ? chain.slice(0, -1) : chain).filter(
    (cutover) => cutover.phase === 'destination-committed' || cutover.phase === 'source-retired'
  )
}

export function tavrodDeltaSourceStore(
  store: Store,
  target: SshTarget,
  moved: readonly TavrodMigrationSourceCutover[],
  /** Older interrupted deltas may still include server-owned groups. */
  journaled?: TavrodMigrationManifest
): TavrodDeltaSourceStore {
  const ids = tavrodMigrationCatalogIds(moved.map((cutover) => cutover.manifest.payload))
  // Never move projects/groups already owned through earlier links.
  const linked = moved.flatMap((cutover) => cutover.linkedRepositoryIds ?? [])
  const linkedGroups = moved.flatMap((cutover) => cutover.linkedProjectGroupIds ?? [])
  const linkedFolders = moved.flatMap((cutover) => cutover.linkedFolderWorkspaceIds ?? [])
  // New rows reference server-owned groups; exporting retained copies could overwrite newer server edits.
  const serverGroups = new Set([...ids.projectGroupIds, ...linkedGroups])
  const exported = new Set(journaled?.payload.projectGroups.map((group) => group.id))
  return tavrodSourceStoreWithout(
    store,
    target,
    {
      ...ids,
      repositoryIds: new Set([...ids.repositoryIds, ...linked]),
      folderWorkspaceIds: new Set([...ids.folderWorkspaceIds, ...linkedFolders]),
      projectGroupIds: serverGroups
    },
    moved.at(-1)?.destinationEnvironmentId,
    new Set([...serverGroups].filter((id) => !exported.has(id)))
  )
}

export function tavrodSourceStoreWithout(
  store: Store,
  target: SshTarget,
  owned: TavrodMigrationCatalogIds,
  destinationEnvironmentId: string | undefined,
  /** Groups the server's record wins for: never exported, even while a moving row sits in one. */
  serverGroupIds: ReadonlySet<string> = new Set()
): TavrodDeltaSourceStore {
  const ownedNow = createTavrodMigrationManifest(store, target, {
    destinationEnvironmentId,
    onlyCatalog: owned
  })
  const view = store.createTavrodMigrationDeltaView(ownedNow)
  return {
    ...view,
    serverOwnedProjectGroupIds: serverGroupIds,
    getSshTarget: (id) => store.getSshTarget(id),
    getSshRemotePtyLeases: (id) => store.getSshRemotePtyLeases(id),
    readTavrodMigrationSourceSnapshotChunk: (...args) =>
      store.readTavrodMigrationSourceSnapshotChunk(...args)
  }
}

export type TavrodDeltaMovePlan = TavrodDeltaMovePreview & {
  manifest: TavrodMigrationManifest
  moved: TavrodMigrationSourceCutover[]
  head: TavrodMigrationSourceCutover
  resumes: TavrodMigrationSourceCutover | null
  source: TavrodDeltaSourceStore
}

export function planTavrodDeltaMove(
  userDataPath: string,
  store: Store,
  target: SshTarget,
  options: { migrationId?: string; now?: () => Date } = {}
): TavrodDeltaMovePlan {
  const environmentId = target.tavrodFence?.environmentId
  if (!environmentId || !target.tavrodFence?.sourceChangedAt) {
    throw new Error('tavrod_delta_not_changed')
  }
  const chain = listTavrodMigrationCutoverChainForTarget(userDataPath, target.id)
  const resumes = unfinishedTavrodDelta(chain)
  const moved = committedTavrodMigrationChain(chain)
  const head = chain.at(resumes ? -2 : -1)
  if (
    !head ||
    !isRetainedTavrodMigrationSourceCutover(head) ||
    moved.at(-1)?.migrationId !== head.migrationId
  ) {
    throw new Error('tavrod_delta_no_retained_migration')
  }
  const source = tavrodDeltaSourceStore(store, target, moved, resumes?.manifest)
  const manifest =
    resumes?.manifest ??
    createTavrodMigrationManifest(source, target, {
      migrationId: options.migrationId,
      now: options.now,
      destinationEnvironmentId: environmentId
    })
  const current = collectTavrodMigrationSourceCatalog(store, target)
  return {
    sshTargetId: target.id,
    environmentId,
    added: catalogRows(manifest.payload),
    notReflected: notReflected(
      current,
      moved.map((cutover) => cutover.manifest.payload)
    ),
    blockers: collectUntransferredDependentBlockers(source, manifest),
    manifest,
    moved,
    head,
    resumes,
    source
  }
}

function catalogRows(catalog: TavrodMigrationCatalogPayload): TavrodDeltaMoveRow[] {
  return [
    ...catalog.repositories.map((row) => ({
      kind: 'repository' as const,
      id: row.id,
      label: row.displayName
    })),
    ...catalog.folderWorkspaces.map((row) => ({
      kind: 'folder-workspace' as const,
      id: row.id,
      label: row.name
    })),
    ...catalog.projectGroups.map((row) => ({
      kind: 'project-group' as const,
      id: row.id,
      label: row.name
    }))
  ]
}

/** Rows earlier migrations moved that an older build has since changed or removed. */
function notReflected(
  current: TavrodMigrationCatalogPayload,
  movedPayloads: readonly TavrodMigrationCatalogPayload[]
): TavrodDeltaMovePreview['notReflected'] {
  const latestMoved = new Map<string, { row: TavrodDeltaMoveRow; identity: string }>()
  for (const payload of movedPayloads) {
    for (const row of catalogRows(payload)) {
      latestMoved.set(`${row.kind}:${row.id}`, { row, identity: identityOf(payload, row) })
    }
  }
  const currentByKey = new Map(
    catalogRows(current).map((row) => [`${row.kind}:${row.id}`, identityOf(current, row)])
  )
  const edited: TavrodDeltaMoveRow[] = []
  const removed: TavrodDeltaMoveRow[] = []
  for (const [key, moved] of latestMoved) {
    const identity = currentByKey.get(key)
    if (identity === undefined) {
      removed.push(moved.row)
    } else if (identity !== moved.identity) {
      edited.push(moved.row)
    }
  }
  return { edited, removed }
}

function identityOf(catalog: TavrodMigrationCatalogPayload, row: TavrodDeltaMoveRow): string {
  switch (row.kind) {
    case 'repository': {
      const repo = catalog.repositories.find((entry) => entry.id === row.id)
      return `${repo?.path}\0${repo?.displayName}`
    }
    case 'folder-workspace': {
      const folder = catalog.folderWorkspaces.find((entry) => entry.id === row.id)
      return `${folder?.folderPath}\0${folder?.name}`
    }
    case 'project-group':
      return catalog.projectGroups.find((entry) => entry.id === row.id)?.name ?? ''
  }
}
