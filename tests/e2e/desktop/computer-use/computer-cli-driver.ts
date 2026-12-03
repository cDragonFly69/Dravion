import { execFile, spawn, type ChildProcess } from 'node:child_process'
import { access, mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { createElectronHomeIsolation } from '../electron-fixtures/electron-home-isolation'

const execFileAsync = promisify(execFile)
const RUNTIME_METADATA_FILE = 'orca-runtime.json'
let tavroDevUserDataPath: string | null = null
let tavroServeProcess: ChildProcess | null = null
let tavroServeStdout = ''
let tavroServeStderr = ''

export type CliResult = {
  stdout: string
  stderr: string
}

type RunTavroCliOptions = {
  retryMissingRuntimeMetadata?: boolean
}

export async function runTavroCli(
  args: string[],
  options: RunTavroCliOptions = {}
): Promise<CliResult> {
  try {
    return await runTavroCliOnce(args)
  } catch (error) {
    if (
      options.retryMissingRuntimeMetadata !== false &&
      isMissingRuntimeMetadataError(args, error)
    ) {
      // Windows can lose the dev runtime while launching the fixture app; reopen once before the desktop action.
      await ensureTavroRuntimeLaunched()
      return await runTavroCliOnce(args)
    }
    throw error
  }
}

async function runTavroCliOnce(args: string[]): Promise<CliResult> {
  const devCli = join(process.cwd(), 'config/scripts/development/launch/tavro-dev.mjs')
  const command = process.env.TAVRO_COMPUTER_CLI ?? process.execPath
  const cliArgs = process.env.TAVRO_COMPUTER_CLI ? args : [devCli, ...args]
  const env = process.env.TAVRO_COMPUTER_CLI
    ? { ...process.env }
    : await createComputerE2ERuntimeEnv()
  try {
    const result = await execFileAsync(command, cliArgs, {
      env,
      maxBuffer: 20 * 1024 * 1024
    })
    return { stdout: result.stdout, stderr: result.stderr }
  } catch (error) {
    if (error && typeof error === 'object' && 'stdout' in error && 'stderr' in error) {
      const output = error as { message: string; stdout: string; stderr: string }
      throw new Error(`${output.message}\nstdout:\n${output.stdout}\nstderr:\n${output.stderr}`)
    }
    throw error
  }
}

export async function ensureTavroRuntimeLaunched(): Promise<void> {
  if (!process.env.TAVRO_COMPUTER_CLI && process.platform === 'win32') {
    await ensureTavroRuntimeServed()
    return
  }
  await runTavroCli(['open', '--json'], { retryMissingRuntimeMetadata: false })
  await waitForTavroRuntimeReady()
}

export async function stopTavroRuntime(): Promise<void> {
  const processToStop = tavroServeProcess
  if (!processToStop?.pid) {
    return
  }
  tavroServeProcess = null
  if (process.platform === 'win32') {
    try {
      await execFileAsync('taskkill.exe', ['/PID', String(processToStop.pid), '/T', '/F'])
    } catch {
      // The foreground test runtime may already have exited.
    }
    return
  }
  processToStop.kill()
}

export function parseJsonOutput<T>(stdout: string): T {
  return JSON.parse(stdout) as T
}

async function getComputerE2eTavroDevUserDataPath(): Promise<string> {
  if (!tavroDevUserDataPath) {
    // Use a fresh profile so a retained dev runtime cannot execute stale provider code.
    tavroDevUserDataPath = await mkdtemp(join(tmpdir(), 'tavro-computer-runtime-'))
  }
  return tavroDevUserDataPath
}

async function waitForTavroRuntimeReady(): Promise<void> {
  const userDataPath = await getComputerE2eTavroDevUserDataPath()
  const metadataPath = join(userDataPath, RUNTIME_METADATA_FILE)
  const deadline = Date.now() + 15000
  let lastError: unknown = null

  while (Date.now() < deadline) {
    try {
      await access(metadataPath)
      const status = parseJsonOutput<{
        result: { runtime: { reachable: boolean } }
      }>((await runTavroCli(['status', '--json'], { retryMissingRuntimeMetadata: false })).stdout)
      if (status.result.runtime.reachable) {
        return
      }
    } catch (error) {
      lastError = error
    }
    await delay(250)
  }

  const detail = [
    lastError instanceof Error ? `Last error: ${lastError.message}` : null,
    tavroServeStdout.trim() ? `serve stdout: ${tavroServeStdout.trim()}` : null,
    tavroServeStderr.trim() ? `serve stderr: ${tavroServeStderr.trim()}` : null
  ]
    .filter(Boolean)
    .join(' ')
  throw new Error(`Tavro runtime metadata was not ready at ${metadataPath}.${detail}`)
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function ensureTavroRuntimeServed(): Promise<void> {
  if (!tavroServeProcess || tavroServeProcess.exitCode !== null) {
    const devCli = join(process.cwd(), 'config/scripts/development/launch/tavro-dev.mjs')
    const env = await createComputerE2ERuntimeEnv()
    tavroServeStdout = ''
    tavroServeStderr = ''
    tavroServeProcess = spawn(process.execPath, [devCli, 'serve', '--no-pairing', '--json'], {
      env,
      windowsHide: true
    })
    tavroServeProcess.stdout?.on('data', (chunk) => {
      tavroServeStdout += String(chunk)
    })
    tavroServeProcess.stderr?.on('data', (chunk) => {
      tavroServeStderr += String(chunk)
    })
    tavroServeProcess.once('exit', () => {
      tavroServeProcess = null
    })
    process.once('exit', () => {
      tavroServeProcess?.kill()
    })
  }
  await waitForTavroRuntimeReady()
}

async function createComputerE2ERuntimeEnv(): Promise<NodeJS.ProcessEnv> {
  const userDataDir =
    process.env.TAVRO_DEV_USER_DATA_PATH ?? (await getComputerE2eTavroDevUserDataPath())
  // Strip ELECTRON_RUN_AS_NODE or the Electron child runs as plain Node.
  const { ELECTRON_RUN_AS_NODE: _electronRunAsNode, ...inheritedEnv } = process.env
  void _electronRunAsNode
  const isolation = createElectronHomeIsolation({
    inheritedEnv,
    launchEnv: {},
    extraEnv: {},
    userDataDir
  })
  return {
    ...isolation.env,
    // Keep CLI and Electron on the same runtime metadata while fixture HOME/Codex isolation remains in force.
    TAVRO_DEV_USER_DATA_PATH: userDataDir
  }
}

function isMissingRuntimeMetadataError(args: string[], error: unknown): boolean {
  if (args[0] !== 'computer') {
    return false
  }
  if (!error || typeof error !== 'object' || !('message' in error)) {
    return false
  }
  const message = String((error as { message?: unknown }).message)
  return (
    message.includes('"code": "runtime_unavailable"') &&
    message.includes('Could not read Tavro runtime metadata')
  )
}
