import { runProcess } from '@tavro/process-host'
import { join } from 'node:path'
import { runKeyedSerializedOperation } from '../../shared/concurrency/keyed-serialized-operations'
import { withFileTransactionLock } from '../filesystem/file-transaction-lock'
import { buildPluginWorkerEnv } from '../plugins/workers/parent-process/plugin-worker-env'
import type { PreparedCodeRuntime } from './code-server-runtime'

const extensionQueues = new Map<string, Promise<void>>()
const EXTENSION_INSTALL_TIMEOUT_MS = 120_000

export function withCodeExtensionLock<T>(
  runtime: PreparedCodeRuntime,
  signal: AbortSignal,
  operation: () => Promise<T>
): Promise<T> {
  return runKeyedSerializedOperation(extensionQueues, runtime.extensionsDirectory, async () => {
    signal.throwIfAborted()
    return withFileTransactionLock(join(runtime.extensionsDirectory, '.dravion-install'), () => {
      signal.throwIfAborted()
      return operation()
    })
  })
}

export async function runCodeExtensionCli(
  runtime: PreparedCodeRuntime,
  args: string[],
  signal: AbortSignal
): Promise<string> {
  signal.throwIfAborted()
  const result = await runProcess({
    program: runtime.program,
    args: [
      runtime.entry,
      '--config',
      runtime.configPath,
      '--user-data-dir',
      runtime.userDataDirectory,
      '--extensions-dir',
      runtime.extensionsDirectory,
      ...args
    ],
    env: buildPluginWorkerEnv(process.env),
    signal,
    timeoutMs: EXTENSION_INSTALL_TIMEOUT_MS,
    maxOutputBytes: 16_384
  })
  signal.throwIfAborted()
  if (result.timedOut) {
    throw new Error('Code extension installation timed out.')
  }
  if (result.code !== 0) {
    throw new Error(
      `Code extension command failed: ${result.stderr || result.stdout || result.signal || result.code}`
    )
  }
  return result.stdout
}
