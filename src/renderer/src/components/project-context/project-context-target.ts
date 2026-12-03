import {
  canonicalExecutionHostId,
  isRepoOnCatalogHost,
  normalizeHostPart,
  parseRoutableExecutionHostId
} from '../../../../shared/execution-host/execution-host'
import type { Repo } from '../../../../shared/repository/repo-types'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import { getRuntimeTargetHostId } from '@/runtime/rpc/targets/runtime-client-target'

export type ProjectContextTarget = {
  repoId: string
  target: RuntimeClientTarget
}

export type ProjectContextTargetResolution =
  | { ok: true; value: ProjectContextTarget }
  | { ok: false; reason: 'unknown-owner' | 'ssh-unsupported' }

export function resolveProjectContextTarget(repo: Repo): ProjectContextTargetResolution {
  const host = parseRoutableExecutionHostId(canonicalExecutionHostId(repo.executionHostId))
  const connectionId = normalizeHostPart(repo.connectionId)
  if (host?.kind === 'ssh' || connectionId !== null) {
    return { ok: false, reason: 'ssh-unsupported' }
  }
  if (host?.kind === 'runtime') {
    if (!normalizeHostPart(host.environmentId)) {
      return { ok: false, reason: 'unknown-owner' }
    }
    return {
      ok: true,
      value: {
        repoId: repo.id,
        target: { kind: 'environment', environmentId: host.environmentId }
      }
    }
  }
  if (isRepoOnCatalogHost(repo)) {
    return { ok: true, value: { repoId: repo.id, target: { kind: 'local' } } }
  }
  return { ok: false, reason: 'unknown-owner' }
}

export function projectContextTargetKey(value: ProjectContextTarget): string {
  return JSON.stringify([getRuntimeTargetHostId(value.target), value.repoId])
}

export function projectContextRepoKey(repo: Repo): string {
  return JSON.stringify([repo.id, repo.executionHostId, repo.connectionId, repo.path])
}
