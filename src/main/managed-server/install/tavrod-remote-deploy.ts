/** Activate under a durable host fence/journal only after candidate readiness. Recover the incumbent only with safe profile state; retain changed state/snapshot for explicit recovery. */
import { logTavrodActivationOutcome } from '../activation/tavrod-activation-outcome-log'
import { join } from 'node:path'
import type { TavrodHostTransport } from './tavrod-host-transport'
import type { TavrodUpdateForce } from '../activation/tavrod-update-plan'
import { TAVROD_INSTALL_MODEL } from './remote-install-model'
import { computeRemoteInstallDir, readLocalFullVersion } from './remote-versioned-install'
import { readTavrodActivationRecord } from '../activation/tavrod-activation-record-store'
import type { TavrodActivationRecord } from '../activation/tavrod-activation-record'
import type { TavrodActivationVerdict } from '../activation/tavrod-activation-gate'
import type { TavrodTerminalCensus } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-terminal-census'
import type { RemoteHostPlatform } from '../../ssh/remote-host/ssh-remote-platform'
import { installTavrodBundle } from './tavrod-remote-install'
import type { InstallLockWait } from './remote-install-lock'
import { getAppEnvironment } from '../../../shared/app-lifecycle/app-environment'
import type { NodeRuntimeTarget } from '../../../shared/node-runtime/node-runtime-pin'
import { TAVROD_STARTUP_READINESS_TIMEOUT_MS } from '../../../shared/remote-runtime/tavrod-distribution/tavrod-profile-preflight'
import { materializeTavrodArtifact } from '../../tavrod/artifact-slots/tavrod-artifact-materializer'
import { readTavrodBundleTarget } from './tavrod-deployment-target'
import { resolveTavrodRuntimeTarget } from '../lifecycle/tavrod-runtime-target'
import {
  tavrodNodeRuntimeInstallOptions,
  type NodeRuntimeDownloadBudget
} from './tavrod-node-runtime-install-options'
import {
  tavrodActivationFenceExists,
  resolveTavrodActivationReadinessTimeout,
  withTavrodActivationLock
} from '../activation/tavrod-activation-lock'
import { activateInstalledTavrod } from '../activation/tavrod-installed-activation'
import { tavrodActivationFenceRefusal } from '../activation/tavrod-activation-fence-hold'

export type TavrodDeployOptions = {
  conn: TavrodHostTransport
  host: RemoteHostPlatform
  remoteHome: string
  /** An already assembled bundle; otherwise materialize the packaged template for this host. */
  localTavrodDir?: string
  /** The bundle's runtime target; read from `localTavrodDir` or probed when absent. */
  target?: NodeRuntimeTarget
  /** Where the pinned runtime archive is cached; defaults beside the tavrod artifact cache. */
  runtimeCacheRoot?: string
  nodePath: string
  userDataDir: string
  bindHost: string
  port: number
  /** Caller supplies a protocol-aware census; unanswered host evidence must never become zero live terminals. */
  census: TavrodTerminalCensus
  /** Bind census to its incumbent record; a changed locked record makes earlier counts unverifiable. */
  censusRecord?: TavrodActivationRecord
  /** WSL only: the record and fence this connect read moments ago; skips the same pre-upload reads. */
  preRead?: { record: TavrodActivationRecord; fenceOpen: boolean }
  /** WSL only: a same-version deploy skips its fence; the caller's wake re-checks under its own. */
  sameVersionFencedByCaller?: boolean
  /** Recount under fence just before stopping the same incumbent; uploads may outdate initial counts and failures stay unverifiable. */
  recountCensus: () => Promise<TavrodTerminalCensus>
  /** Best-effort reopen when incumbent keeps serving; admission also expires server-side. */
  releaseIncumbentAdmission: () => Promise<void>
  force?: TavrodUpdateForce
  /** The Tavro app version activating, recorded so an older client never downgrades the host. */
  appVersion?: string
  /** Reapply version policy under lock because peer activation/stop may land during upload. */
  admitRecord?: (record: TavrodActivationRecord, candidateVersion: string) => string | null
  readinessTimeoutMs?: number
  /** WSL only; SSH hosts always re-hash the runtime (see `installTavrodBundle`). */
  recordedNodeRuntimeProbe?: boolean
  /** WSL only: bounded Node runtime downloads; SSH keeps the default timing. */
  nodeRuntimeDownload?: NodeRuntimeDownloadBudget
  /** WSL only: the host is a distro on this machine (see `installTavrodBundle`). */
  localWslHost?: boolean
  /** Another install holds this version's lock; lets the UI say what the connect waits for. */
  onInstallLockWait?: (wait: InstallLockWait | null) => void
  now?: () => Date
  sleep?: (ms: number) => Promise<void>
  signal?: AbortSignal
}

export type TavrodDeployResult =
  | { outcome: 'installed-and-activated'; fullVersion: string; verdict: TavrodActivationVerdict }
  | { outcome: 'already-active'; fullVersion: string }
  | {
      outcome: 'installed-not-activated'
      fullVersion: string
      code: string
      reason: string
      /** The candidate's own preflight or launch check failed; a deferral never sets this. */
      startCheckFailed?: true
      /** This deploy uploaded the slot rather than finding it already installed. */
      freshlyInstalled?: true
      /** Full force may pass this uncounted-census deferral once the candidate proves no daemon. */
      forceable?: true
    }

export async function deployTavrod(
  input: TavrodDeployOptions,
  retryClearedFence = true
): Promise<TavrodDeployResult> {
  const target =
    input.target ??
    (input.localTavrodDir
      ? readTavrodBundleTarget(input.localTavrodDir)
      : await resolveTavrodRuntimeTarget(input))
  const runtimeCacheRoot =
    input.runtimeCacheRoot ?? join(getAppEnvironment().getPath('userData'), 'tavrod-artifacts')
  const options = {
    ...input,
    target,
    readinessTimeoutMs: resolveTavrodActivationReadinessTimeout(
      input.readinessTimeoutMs,
      TAVROD_STARTUP_READINESS_TIMEOUT_MS
    ),
    ...tavrodNodeRuntimeInstallOptions(target, runtimeCacheRoot, input),
    localTavrodDir:
      input.localTavrodDir ?? (await materializeTavrodArtifact(target, { signal: input.signal }))
  }
  const fullVersion = readLocalFullVersion(options.localTavrodDir)
  const remoteDir = computeRemoteInstallDir(TAVROD_INSTALL_MODEL, options.remoteHome, fullVersion)
  const held = async (): Promise<TavrodDeployResult> => {
    const { cleared, ...refusal } = await tavrodActivationFenceRefusal(options, 'update')
    // Retry one cleared abandoned fence; repeated abandonment must surface to the caller.
    if (cleared && retryClearedFence) {
      return deployTavrod(
        {
          ...input,
          preRead: undefined,
          sameVersionFencedByCaller: undefined,
          target,
          localTavrodDir: options.localTavrodDir
        },
        false
      )
    }
    return { outcome: 'installed-not-activated', fullVersion, ...refusal }
  }
  // Refuse before upload, then re-read both admission inputs under fence.
  const preUploadRecord = options.preRead?.record ?? (await readTavrodActivationRecord(options))
  const censusRecord = options.censusRecord ?? preUploadRecord
  // An unanswered probe only skips this shortcut; lock acquisition still arbitrates.
  if (
    !options.preRead?.fenceOpen &&
    (await tavrodActivationFenceExists(options).catch(() => false))
  ) {
    return held()
  }

  const installed = await installTavrodBundle(options, fullVersion, remoteDir)
  if (options.sameVersionFencedByCaller && preUploadRecord.active === fullVersion) {
    return { outcome: 'already-active', fullVersion }
  }

  const result = await logTavrodActivationOutcome(
    `update to ${fullVersion}`,
    () =>
      withTavrodActivationLock(
        options,
        (lock) =>
          activateInstalledTavrod({ ...options, censusRecord }, fullVersion, remoteDir, lock),
        held
      ),
    ['installed-and-activated', 'already-active']
  )
  return installed === 'uploaded' && result.outcome === 'installed-not-activated'
    ? { ...result, freshlyInstalled: true }
    : result
}
