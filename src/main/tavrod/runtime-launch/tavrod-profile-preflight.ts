import { z } from 'zod'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { preflightProfileStateRuntime } from '../../persistence/profile-state/startup/profile-state-runtime-preflight'
import {
  TAVROD_STARTUP_PREFLIGHT_FLAG,
  TAVROD_PROFILE_PREFLIGHT_TIMEOUT_MS,
  parseTavrodProfilePreflight,
  tavrodProfilePreflightResponseSchema,
  type TavrodProfilePreflightResponse
} from '../../../shared/remote-runtime/tavrod-distribution/tavrod-profile-preflight'
import { readTavrodArtifactIdentity } from '../artifact-slots/tavrod-artifact-identity'
import { TAVROD_EXIT_CONFIGURATION } from '../serve-startup/tavrod-configuration-exit'
import {
  TAVROD_SERVER_ENTRY_FILENAME,
  TAVROD_VERSION_FILENAME
} from '../../../shared/remote-runtime/tavrod-distribution/tavrod-artifacts'
import { TAVROD_NODE_RUNTIME_IDENTITY } from '../../../shared/remote-runtime/tavrod-distribution/tavrod-node-runtime-identity'
import { runProcess } from '@tavro/process-host'
import { preflightTavrodNativeRuntime } from '../native-runtime/tavrod-runtime-native-preflight'
import { tavrodCompileCacheEnv } from './tavrod-compile-cache'
import {
  consumeTavrodStartupQualification,
  discardTavrodStartupQualification,
  isQualifiableTavrodSlot,
  tavrodStartupQualificationKey,
  recordTavrodStartupQualification
} from './tavrod-startup-qualification'
import {
  isRunningAsBundledTavrodRuntime,
  TavrodBundledRuntimeError,
  resolveBundledTavrodSlot
} from './tavrod-bundled-runtime'

let pendingQualification: { directory: string; key: string } | null = null
// The last marker write; recording fails open, so it never rejects.
let markerRecording: Promise<void> = Promise.resolve()

/** Qualify packaged startup before touching profile indexes, data-root locks or imports. */
export async function preflightBundledTavrodStartup(): Promise<boolean> {
  const directory = resolveBundledTavrodSlot()
  if (!isRunningAsBundledTavrodRuntime(directory)) {
    return false
  }
  const identity = await readInstalledVersion(directory)
  // Windows' child also proves the process identity table, which depends on host services.
  const key =
    process.platform === 'win32' || !isQualifiableTavrodSlot(directory)
      ? null
      : await tavrodStartupQualificationKey(directory, identity).catch(() => null)
  if (key && (await consumeTavrodStartupQualification(directory, key))) {
    pendingQualification = { directory, key }
    return true
  }
  try {
    await runStartupPreflightChild(directory, identity)
  } catch (error) {
    if (key) {
      await discardTavrodStartupQualification(directory)
    }
    throw error
  }
  pendingQualification = key ? { directory, key } : null
  return false
}

/** node-pty failed to load at spawn: the next launch must re-probe and report why. */
export async function discardBundledTavrodStartupQualification(): Promise<void> {
  pendingQualification = null
  // A record still renaming its marker into place would recreate it after an earlier unlink.
  await markerRecording
  const directory = resolveBundledTavrodSlot()
  if (process.platform !== 'win32' && isQualifiableTavrodSlot(directory)) {
    await discardTavrodStartupQualification(directory)
  }
}

/** A launch whose node-pty probe did not pass must not let the next one skip either probe. */
export function forgetBundledTavrodStartupQualification(): void {
  pendingQualification = null
}

async function runStartupPreflightChild(directory: string, identity: string): Promise<void> {
  const nonce = randomUUID()
  // Keep disposable SQLite ownership and native state out of the serving process.
  const result = await runProcess({
    program: process.execPath,
    args: [join(directory, TAVROD_SERVER_ENTRY_FILENAME), TAVROD_STARTUP_PREFLIGHT_FLAG, nonce],
    // Reuse the serving runtime code cache for this identical bundle.
    env: { ...process.env, TAVRO_BACKGROUND_LAUNCH: '1', ...tavrodCompileCacheEnv(directory) },
    timeoutMs: TAVROD_PROFILE_PREFLIGHT_TIMEOUT_MS,
    maxOutputBytes: 64 * 1024,
    terminationBarrier: true
  })
  if (result.code !== 0 || result.timedOut || result.outputTruncated) {
    const Failure = result.code === TAVROD_EXIT_CONFIGURATION ? TavrodBundledRuntimeError : Error
    throw new Failure(`The bundled Tavro runtime failed readiness: ${result.stderr}`)
  }
  try {
    parseTavrodProfilePreflight(result.stdout, nonce, TAVROD_NODE_RUNTIME_IDENTITY, identity)
  } catch (cause) {
    throw new TavrodBundledRuntimeError('The bundled runtime returned invalid readiness identity', {
      cause
    })
  }
}

/** Call once readiness is published: only a launch that got there lets the next one skip. */
export async function confirmBundledTavrodStartupQualified(): Promise<void> {
  const qualified = pendingQualification
  pendingQualification = null
  if (qualified) {
    markerRecording = recordTavrodStartupQualification(qualified.directory, qualified.key)
    await markerRecording
  }
}

export async function runTavrodProfilePreflight(
  nonce: string | undefined,
  options: { nativeFeatures?: boolean; servedUserDataPath?: string } = {}
): Promise<void> {
  const checkedNonce = z.string().uuid().parse(nonce)
  const directory = resolveBundledTavrodSlot()
  let artifactVersion: string
  try {
    artifactVersion = await readTavrodArtifactIdentity(directory)
  } catch (cause) {
    throw new TavrodBundledRuntimeError('The bundled Tavro artifacts are incomplete or altered', {
      cause
    })
  }
  const result = await preflightProfileStateRuntime()
  // Host Node rollback launchers do not serve the bundled slot.
  if (isRunningAsBundledTavrodRuntime(directory)) {
    await preflightTavrodNativeRuntime(options)
  }
  const response: TavrodProfilePreflightResponse = {
    type: 'tavro_profile_state_ready',
    nonce: checkedNonce,
    runtime: 'node',
    runtimeVersion: process.versions.node,
    artifactVersion,
    ...result,
    ...(options.servedUserDataPath === undefined
      ? {}
      : { liveDaemonProtocols: await readServedDaemonProtocols(options.servedUserDataPath) })
  }
  console.log(JSON.stringify(response))
}

/** The served data root, never this probe's own, decides which daemons a restart must reach. */
async function readServedDaemonProtocols(servedUserDataPath: string): Promise<number[] | null> {
  // A failed probe leaves the crossing unverifiable; it must not fail the candidate itself.
  try {
    // Import lazily: startup preflight loads this module and needs no daemon code.
    const [{ listLiveDaemonProtocols }, { daemonRuntimeDirFor }, protocol] = await Promise.all([
      import('../../daemon/launch/daemon-generation-liveness'),
      import('../../daemon/endpoint/publication/daemon-runtime-dir'),
      import('../../daemon/protocol/daemon-protocol-version')
    ])
    return await listLiveDaemonProtocols(daemonRuntimeDirFor(servedUserDataPath), [
      protocol.PROTOCOL_VERSION,
      ...protocol.PREVIOUS_DAEMON_PROTOCOL_VERSIONS
    ])
  } catch {
    return null
  }
}

async function readInstalledVersion(directory: string): Promise<string> {
  try {
    return tavrodProfilePreflightResponseSchema.shape.artifactVersion.parse(
      (await readFile(join(directory, TAVROD_VERSION_FILENAME), 'utf8')).trim()
    )
  } catch (cause) {
    throw new TavrodBundledRuntimeError(
      'The installed Tavro artifact version is missing or invalid',
      {
        cause
      }
    )
  }
}
