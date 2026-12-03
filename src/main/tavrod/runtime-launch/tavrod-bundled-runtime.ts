import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { constants } from 'node:os'
import { spawnProcess } from '@tavro/process-host'
import { resolveTavrodInstallRoot } from '../host-runtime/tavrod-app-paths'
import { TAVROD_EXIT_CONFIGURATION } from '../serve-startup/tavrod-configuration-exit'
import {
  TAVROD_NODE_RUNTIME_MARKER_FILENAME,
  TAVROD_SERVER_TARGET_FILENAME,
  TAVROD_VERSION_FILENAME,
  tavrodNodeRuntimeRelativePath
} from '../../../shared/remote-runtime/tavrod-distribution/tavrod-artifacts'
import { NODE_RUNTIME_PIN, nodeRuntimeAsset } from '../../../shared/node-runtime/node-runtime-pin'

export class TavrodBundledRuntimeError extends Error {}
export const TAVROD_BUNDLED_LAUNCHER_ENV = 'TAVRO_BUNDLED_LAUNCHER_CHANNEL'

/** Null for unpackaged entries; reject torn/foreign runtime references in packaged slots. */
export function resolveBundledTavrodRuntime(directory: string): string | null {
  const markerPath = join(directory, TAVROD_NODE_RUNTIME_MARKER_FILENAME)
  const targetPath = join(directory, TAVROD_SERVER_TARGET_FILENAME)
  const hasMarker = existsSync(markerPath)
  const hasTarget = existsSync(targetPath)
  if (!hasMarker && !hasTarget && !existsSync(join(directory, TAVROD_VERSION_FILENAME))) {
    return null
  }
  if (!hasTarget) {
    throw new TavrodBundledRuntimeError('The bundled Tavro runtime target is missing')
  }
  if (!hasMarker) {
    throw new TavrodBundledRuntimeError('The bundled Tavro runtime reference is missing')
  }
  const target = readFileSync(targetPath, 'utf8').trim()
  // Compat targets use the same Node version built for older glibc.
  const asset = nodeRuntimeAsset(target)
  if (!asset) {
    throw new TavrodBundledRuntimeError(`The bundled Tavro runtime target is invalid: ${target}`)
  }
  const executableSha256 = readFileSync(markerPath, 'utf8').trim()
  // Validate the exact runtime pin: this marker becomes a path segment.
  if (executableSha256 !== asset.executableSha256) {
    throw new TavrodBundledRuntimeError(
      `The bundled Tavro runtime reference does not name Node ${NODE_RUNTIME_PIN.version}`
    )
  }
  const runtime = join(directory, ...tavrodNodeRuntimeRelativePath(target, executableSha256))
  if (!existsSync(runtime)) {
    throw new TavrodBundledRuntimeError('The bundled Tavro runtime is missing')
  }
  return runtime
}

export function resolveBundledTavrodSlot(script = process.argv[1]): string {
  return resolveTavrodInstallRoot(script && realpathSync(script))
}

export function isRunningAsBundledTavrodRuntime(directory: string): boolean {
  const runtime = resolveBundledTavrodRuntime(directory)
  return runtime !== null && realpathSync(process.execPath) === realpathSync(runtime)
}

/** Reject substituted runtimes before opening profile state. */
export function assertTavrodServerRuntime(): void {
  if (Number(process.versions.node.split('.')[0]) < 24) {
    throw new TavrodBundledRuntimeError('The Tavro server requires Node.js 24 or newer')
  }
  const directory = resolveBundledTavrodSlot()
  const runtime = resolveBundledTavrodRuntime(directory)
  if (runtime && !isRunningAsBundledTavrodRuntime(directory)) {
    throw new TavrodBundledRuntimeError('Start the Tavro server with its bundled Node.js runtime')
  }
  if (runtime && process.versions.node !== NODE_RUNTIME_PIN.version) {
    throw new TavrodBundledRuntimeError(
      `The bundled Tavro runtime must be Node ${NODE_RUNTIME_PIN.version}`
    )
  }
}

/** Hand old service commands to pinned Node before they can open profile state. */
export function handoffToBundledTavrod(): boolean {
  const script = process.argv[1]
  if (!script) {
    return false
  }
  const entry = realpathSync(script)
  const runtime = resolveBundledTavrodRuntime(dirname(entry))
  if (!runtime) {
    return false
  }
  if (realpathSync(process.execPath) === realpathSync(runtime)) {
    if (process.versions.node !== NODE_RUNTIME_PIN.version) {
      throw new TavrodBundledRuntimeError(
        `The bundled Tavro runtime must be Node ${NODE_RUNTIME_PIN.version}`
      )
    }
    return false
  }
  const child = spawnProcess({
    program: runtime,
    args: [entry, ...process.argv.slice(2)],
    env: { ...process.env, [TAVROD_BUNDLED_LAUNCHER_ENV]: '1' },
    // Detach so Windows child jobs cannot kill the runtime before launcher-disconnect cleanup.
    detached: true,
    stdio: ['inherit', 'inherit', 'inherit', 'ipc']
  })
  // Node resets nohup; stop through INT/TERM or owner loss instead.
  const ignoreHangup = (): void => {}
  if (process.platform !== 'win32') {
    process.on('SIGHUP', ignoreHangup)
  }
  const forwards = (['SIGINT', 'SIGTERM'] as const).map((signal) => {
    const forward = (): void => {
      if (process.platform === 'win32') {
        // Detached Windows children have their own console; disconnect allows durable shutdown.
        if (child.connected) {
          child.disconnect()
        }
      } else {
        child.kill(signal)
      }
    }
    process.on(signal, forward)
    return { signal, forward }
  })
  const cleanup = (): void => {
    process.off('SIGHUP', ignoreHangup)
    for (const { signal, forward } of forwards) {
      process.off(signal, forward)
    }
  }
  child.once('error', (error) => {
    cleanup()
    console.error('tavrod: could not start the bundled runtime:', error.message)
    process.exit(TAVROD_EXIT_CONFIGURATION)
  })
  child.once('exit', (code, signal) => {
    cleanup()
    if (signal && process.platform !== 'win32') {
      process.kill(process.pid, signal)
      return
    }
    process.exit(code ?? (signal ? 128 + constants.signals[signal] : 1))
  })
  return true
}
