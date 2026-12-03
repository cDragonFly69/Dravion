import { createHash } from 'node:crypto'
import type { TavrodMigrationCatalogPayload } from '../../../../shared/tavrod-migration/tavrod-migration-manifest'
import {
  MAX_TAVROD_MIGRATION_FOLDER_WORKSPACES,
  MAX_TAVROD_MIGRATION_REPOSITORIES
} from '../../../../shared/tavrod-migration/tavrod-migration-manifest-fields'

import {
  isRetainedTavrodMigrationSourceCutover,
  type TavrodMigrationSourceCutover
} from '../../../../shared/tavrod-migration/tavrod-migration-source-cutover'

import { listEnvironments } from '../../../../shared/remote-runtime/host-store/runtime-environment-store'
import { getTavrodSshDeployment } from '../../../../shared/remote-runtime/host-catalog/runtime-environments'
import type { SshTarget } from '../../../../shared/remote-runtime/ssh/ssh-types'
import type { Store } from '../../loading-store/store'
import { collectTavrodMigrationSourceCatalog } from '../source/catalog/tavrod-source-catalog'
import {
  listTavrodMigrationCutoverChainForTarget,
  writeTavrodMigrationSourceCutover
} from '../cutover-journals/tavrod-migration-cutover-journal'

import { tavrodMigrationCatalogIds } from '../source/catalog/tavrod-migration-manifest-export'
import type { CatalogStore } from '../source/catalog/tavrod-source-visibility'

type TargetStore = Pick<Store, 'getSshTargets' | 'updateSshTarget'>

/** Keep the identity-only fingerprint format stable for older builds; timestamps must not create source changes. */
export function tavrodCatalogFingerprint(catalog: TavrodMigrationCatalogPayload): string {
  return createHash('sha256')
    .update(
      JSON.stringify([
        catalog.repositories.map((repo) => `${repo.id}\0${repo.path}`).sort(),
        catalog.folderWorkspaces.map((folder) => `${folder.id}\0${folder.folderPath}`).sort(),
        catalog.projectGroups.map((group) => group.id).sort()
      ])
    )
    .digest('hex')
}

export function currentTavrodSourceFingerprint(
  store: CatalogStore,
  target: Pick<SshTarget, 'id'>
): string {
  return tavrodCatalogFingerprint(collectTavrodMigrationSourceCatalog(store, target))
}

type UnmovedTavrodSourceRows = { repositoryIds: string[]; folderWorkspaceIds: string[] }

/** Delta candidates exclude moved/linked/explicitly kept projects and folders. Group organization alone never represents new server work. */
export function unmovedTavrodSourceRows(
  current: TavrodMigrationCatalogPayload,
  chain: readonly TavrodMigrationSourceCutover[]
): UnmovedTavrodSourceRows {
  const moved = tavrodMigrationCatalogIds(chain.map((cutover) => cutover.manifest.payload))
  const repositories = new Set([
    ...moved.repositoryIds,
    ...chain.flatMap((cutover) => [
      ...(cutover.linkedRepositoryIds ?? []),
      ...(cutover.keptRepositoryIds ?? [])
    ])
  ])
  const folders = new Set([
    ...moved.folderWorkspaceIds,
    ...chain.flatMap((cutover) => [
      ...(cutover.linkedFolderWorkspaceIds ?? []),
      ...(cutover.keptFolderWorkspaceIds ?? [])
    ])
  ])
  return {
    repositoryIds: current.repositories.map((row) => row.id).filter((id) => !repositories.has(id)),
    folderWorkspaceIds: current.folderWorkspaces
      .map((row) => row.id)
      .filter((id) => !folders.has(id))
  }
}

function retainedTavrodSourceBaseline(head: TavrodMigrationSourceCutover): string {
  return head.sourceBaselineFingerprint ?? tavrodCatalogFingerprint(head.manifest.payload)
}

export function withKeptTavrodSourceRows(
  head: TavrodMigrationSourceCutover,
  unmoved: UnmovedTavrodSourceRows
): TavrodMigrationSourceCutover {
  const keptRepositoryIds = [...(head.keptRepositoryIds ?? []), ...unmoved.repositoryIds]
  const keptFolderWorkspaceIds = [
    ...(head.keptFolderWorkspaceIds ?? []),
    ...unmoved.folderWorkspaceIds
  ]
  // Beyond kept-row bounds, the baseline fingerprint still records explicit reconciliation.
  return keptRepositoryIds.length <= MAX_TAVROD_MIGRATION_REPOSITORIES &&
    keptFolderWorkspaceIds.length <= MAX_TAVROD_MIGRATION_FOLDER_WORKSPACES
    ? { ...head, keptRepositoryIds, keptFolderWorkspaceIds }
    : head
}

type RetainedSourceReview = {
  verdict: 'unchanged' | 'changed'
  unrecordedKeptRows: UnmovedTavrodSourceRows | null
}

/** New rows mark changed only when baseline differs; older explicit-keeps lack row lists and rely on that baseline. */
function reviewRetainedTavrodSource(
  store: CatalogStore,
  target: Pick<SshTarget, 'id'>,
  chain: readonly TavrodMigrationSourceCutover[],
  head: TavrodMigrationSourceCutover
): RetainedSourceReview {
  const current = collectTavrodMigrationSourceCatalog(store, target)
  const unmoved = unmovedTavrodSourceRows(current, chain)
  if (unmoved.repositoryIds.length === 0 && unmoved.folderWorkspaceIds.length === 0) {
    return { verdict: 'unchanged', unrecordedKeptRows: null }
  }
  if (tavrodCatalogFingerprint(current) !== retainedTavrodSourceBaseline(head)) {
    return { verdict: 'changed', unrecordedKeptRows: null }
  }
  return { verdict: 'unchanged', unrecordedKeptRows: unmoved }
}

/** At startup, restore generation-matched managed fences and detect retained-source additions. Failed reconciliation leaves state unchanged. */
export async function reconcileManagedTavrodSshTargets(
  userDataPath: string,
  store: CatalogStore & TargetStore,
  now: () => Date = () => new Date()
): Promise<void> {
  try {
    await restoreFencesFromManagedServers(userDataPath, store)
    markChangedRetainedSources(userDataPath, store, now)
  } catch (error) {
    console.warn('[ssh] Could not reconcile managed Tavro server hosts:', error)
  }
}

async function restoreFencesFromManagedServers(
  userDataPath: string,
  store: TargetStore
): Promise<void> {
  const targets = new Map(store.getSshTargets().map((target) => [target.id, target]))
  for (const environment of await listEnvironments(userDataPath)) {
    const deployment = getTavrodSshDeployment(environment)
    const target = deployment ? targets.get(deployment.sshTargetId) : undefined
    // Recreated ids identify new registrations; restore fences only for matching generation.
    if (target && !target.tavrodFence && target.generation === deployment?.sshTargetGeneration) {
      store.updateSshTarget(target.id, { tavrodFence: { environmentId: environment.id } })
    }
  }
}

function markChangedRetainedSources(
  userDataPath: string,
  store: CatalogStore & TargetStore,
  now: () => Date
): void {
  for (const target of store.getSshTargets()) {
    const fence = target.tavrodFence
    const chain = fence ? listTavrodMigrationCutoverChainForTarget(userDataPath, target.id) : []
    const head = chain.at(-1)
    if (!fence || !head || fence.environmentId !== head.destinationEnvironmentId) {
      continue
    }
    // Restore an interrupted delta's changed mark so reconnect resumes its journal.
    const interruptedDelta =
      head.supersedesMigrationId !== undefined &&
      (head.phase === 'source-fenced' || head.phase === 'destination-staged')
    const review =
      !interruptedDelta && isRetainedTavrodMigrationSourceCutover(head)
        ? reviewRetainedTavrodSource(store, target, chain, head)
        : null
    const kept = review?.unrecordedKeptRows
      ? withKeptTavrodSourceRows(head, review.unrecordedKeptRows)
      : head
    if (kept !== head) {
      // Record kept rows once so later group edits cannot turn them into new additions.
      writeTavrodMigrationSourceCutover(userDataPath, kept)
    }
    if (fence.sourceChangedAt) {
      // Clear older builds' marks for removals/group edits that delta migration cannot carry (#31523).
      if (review?.verdict === 'unchanged') {
        const { sourceChangedAt: _lifted, ...unmarked } = fence
        store.updateSshTarget(target.id, { tavrodFence: unmarked })
      }
      continue
    }
    if (interruptedDelta || review?.verdict === 'changed') {
      store.updateSshTarget(target.id, {
        tavrodFence: { ...fence, sourceChangedAt: now().toISOString() }
      })
    }
  }
}
