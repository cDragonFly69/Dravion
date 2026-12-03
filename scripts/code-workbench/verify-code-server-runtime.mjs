import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { runProcess } from '@tavro/process-host'
import { sha256File } from '../../config/scripts/node-runtime/archive-identity/update-node-runtime-pin.mjs'
import manifest from './runtime-manifest.cjs'

const { assertRuntimeInstalled, runtimeFiles, runtimePin, runtimeRoot } = manifest
const { values } = parseArgs({
  options: {
    target: { type: 'string', default: `${process.platform}-${process.arch}` },
    directory: { type: 'string', default: runtimeRoot },
    'static-only': { type: 'boolean', default: false }
  }
})
const directory = resolve(values.directory)
const metadata = assertRuntimeInstalled(directory, values.target)
for (const file of runtimeFiles(values.target)) {
  if (metadata.fileSha256?.[file] !== (await sha256File(join(directory, file)))) {
    throw new Error(`Runtime file differs from pinned installation: ${file}`)
  }
}
const result = {
  status: 'verified',
  runtimeRoot: directory,
  target: values.target,
  version: runtimePin.version,
  codeVersion: runtimePin.codeVersion,
  archiveSha256: metadata.sha256
}
if (!values['static-only']) {
  if (values.target !== `${process.platform}-${process.arch}`) {
    throw new Error('Cannot execute a foreign runtime; use --static-only')
  }
  const temporary = await mkdtemp(join(tmpdir(), 'dravion-code-server-version-'))
  const nodeBinary = join(directory, 'lib', process.platform === 'win32' ? 'node.exe' : 'node')
  const env = {
    ...process.env,
    TAVRO_BACKGROUND_LAUNCH: '1',
    HOME: temporary,
    USERPROFILE: temporary,
    XDG_CONFIG_HOME: join(temporary, 'config'),
    XDG_DATA_HOME: join(temporary, 'data')
  }
  for (const name of [
    'NODE_OPTIONS',
    'NODE_PATH',
    'ELECTRON_RUN_AS_NODE',
    'PASSWORD',
    'HASHED_PASSWORD',
    'VSCODE_IPC_HOOK_CLI',
    'CODE_SERVER_SESSION_SOCKET'
  ]) {
    delete env[name]
  }
  try {
    const configPath = join(temporary, 'config.yaml')
    await writeFile(configPath, '{}\n')
    const nodeResult = await runProcess({
      program: nodeBinary,
      args: ['--version'],
      env,
      timeoutMs: 60_000
    })
    if (nodeResult.code !== 0) {
      throw new Error(`Bundled Node failed: ${nodeResult.stderr}`)
    }
    const codeResult = await runProcess({
      program: nodeBinary,
      args: [directory, '--config', configPath, '--version'],
      env,
      timeoutMs: 60_000
    })
    if (codeResult.code !== 0 || !codeResult.stdout.startsWith(`${runtimePin.version} `)) {
      throw new Error(`code-server --version failed: ${codeResult.stderr || codeResult.stdout}`)
    }
    result.nodeVersion = nodeResult.stdout.trim()
    result.versionOutput = codeResult.stdout.trim()
  } finally {
    await rm(temporary, { recursive: true, force: true })
  }
}
console.log(JSON.stringify(result, null, 2))
