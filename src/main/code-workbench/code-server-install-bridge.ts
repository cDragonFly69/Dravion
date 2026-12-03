import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { runCodeExtensionCli, withCodeExtensionLock } from './code-server-extension-cli'
import type { PreparedCodeRuntime } from './code-server-runtime'
import { isCodeServerRecord } from './code-server-validation'

export async function installCodeBridge(
  runtime: PreparedCodeRuntime,
  extensionDirectory: string,
  signal: AbortSignal
): Promise<void> {
  return withCodeExtensionLock(runtime, signal, () =>
    installBridge(runtime, extensionDirectory, signal)
  )
}

const verifiedBridgeMatches = new Set<string>()

async function installBridge(
  runtime: PreparedCodeRuntime,
  extensionDirectory: string,
  signal: AbortSignal
): Promise<void> {
  const matchKey = `${runtime.program}\0${extensionDirectory}`
  if (!verifiedBridgeMatches.has(matchKey)) {
    const builtin = join(dirname(runtime.program), 'vscode', 'extensions', 'dravion-workbench')
    const [manifest, source, builtinManifest, builtinSource] = await Promise.all([
      readFile(join(extensionDirectory, 'package.json')),
      readFile(join(extensionDirectory, 'extension.cjs')),
      readFile(join(builtin, 'package.json')),
      readFile(join(builtin, 'extension.cjs'))
    ])
    const metadata: unknown = JSON.parse(manifest.toString())
    if (
      !isCodeServerRecord(metadata) ||
      metadata.publisher !== 'dravion' ||
      metadata.name !== 'dravion-workbench' ||
      typeof metadata.version !== 'string' ||
      !/^\d+\.\d+\.\d+$/.test(metadata.version)
    ) {
      throw new Error('The bundled Code bridge manifest is invalid.')
    }
    if (!manifest.equals(builtinManifest) || !source.equals(builtinSource)) {
      throw new Error('The built-in Code bridge does not match this application. Rebuild Tavro.')
    }
    verifiedBridgeMatches.add(matchKey)
  }
  signal.throwIfAborted()
  let profile: unknown
  try {
    profile = JSON.parse(
      await readFile(join(runtime.extensionsDirectory, 'extensions.json'), 'utf8')
    )
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') {
      return
    }
    throw error
  }
  if (!Array.isArray(profile)) {
    throw new Error('The Code extension profile index is invalid.')
  }
  if (
    profile.some(
      (entry: unknown) =>
        isCodeServerRecord(entry) &&
        isCodeServerRecord(entry.identifier) &&
        entry.identifier.id === 'dravion.dravion-workbench'
    )
  ) {
    // A profile copy inside the opened folder is blocked in Restricted Mode and shadows the builtin.
    const emptyBuiltins = await mkdtemp(join(dirname(runtime.configPath), 'bridge-migration-'))
    try {
      await runCodeExtensionCli(
        runtime,
        [
          '--builtin-extensions-dir',
          emptyBuiltins,
          '--uninstall-extension',
          'dravion.dravion-workbench'
        ],
        signal
      )
    } finally {
      await rm(emptyBuiltins, { recursive: true, force: true })
    }
  }
}
