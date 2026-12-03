import { once } from 'node:events'
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, afterAll, describe, expect, it } from 'vitest'
import { startCodeServerProcess } from './code-server-process'
import type { PreparedCodeRuntime } from './code-server-runtime'

let bundleDirectory: string
let supervisorEntry: string
beforeAll(async () => {
  bundleDirectory = await mkdtemp(join(tmpdir(), 'code-supervisor-test-'))
  supervisorEntry = join(bundleDirectory, 'supervisor.cjs')
  await build({
    entryPoints: ['src/main/code-workbench/code-server-supervisor-entry.ts'],
    outfile: supervisorEntry,
    bundle: true,
    platform: 'node',
    format: 'cjs',
    logLevel: 'silent'
  })
})
afterAll(async () => {
  if (bundleDirectory) {
    await rm(bundleDirectory, { recursive: true, force: true })
  }
})

async function fixture() {
  const directory = await mkdtemp(join(tmpdir(), 'code-process-test-'))
  const entry = join(directory, 'server.cjs')
  const pidFile = join(directory, 'child.pid')
  const serverPidFile = join(directory, 'server.pid')
  await writeFile(
    entry,
    `
const { spawn } = require('node:child_process')
const { writeFileSync } = require('node:fs')
const server = require('node:http').createServer((_request, response) => response.end('test'))
// Fork only after bind succeeds, so a denied listener cannot strand a detached child.
server.listen(0, '127.0.0.1', () => {
  const child = spawn(process.execPath, ['-e', "process.on('SIGTERM', () => {}); process.on('SIGHUP', () => {}); setInterval(() => {}, 1000)"], { detached: true, stdio: 'ignore' })
  writeFileSync(process.env.TEST_CHILD_PID_FILE, String(child.pid))
  writeFileSync(process.env.TEST_SERVER_PID_FILE, String(process.pid))
  process.stdout.write('HTTP server listening on http://127.0.0.1:' + server.address().port + '/\\n')
})
process.on('SIGTERM', () => {})
process.on('SIGHUP', () => {})
`
  )
  const runtime: PreparedCodeRuntime = {
    program: process.execPath,
    supervisorEntry,
    entry,
    userDataDirectory: directory,
    extensionsDirectory: directory,
    configPath: join(directory, 'config.yaml')
  }
  const env = {
    PATH: process.env.PATH,
    HOME: directory,
    TEST_CHILD_PID_FILE: pidFile,
    TEST_SERVER_PID_FILE: serverPidFile
  }
  const cleanup = async () => {
    for (const file of [pidFile, serverPidFile]) {
      let pid: number
      try {
        pid = Number(await readFile(file, 'utf8'))
      } catch (error) {
        if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') {
          continue
        }
        throw error
      }
      try {
        process.kill(pid, 'SIGKILL')
      } catch (error) {
        if (!(error && typeof error === 'object' && 'code' in error && error.code === 'ESRCH')) {
          throw error
        }
      }
    }
    await rm(directory, { recursive: true, force: true })
  }
  return { directory, runtime, env, pidFile, serverPidFile, cleanup }
}

async function ready(child: ChildProcess): Promise<void> {
  let output = ''
  await new Promise<void>((resolve, reject) => {
    const receive = (chunk: Buffer) => {
      output += chunk.toString()
      if (output.includes('HTTP server listening on')) {
        child.stdout!.removeListener('data', receive)
        child.removeListener('exit', failed)
        resolve()
      }
    }
    const failed = () => reject(new Error('Controlled Code process exited before readiness'))
    child.stdout!.on('data', receive)
    child.once('exit', failed)
    child.once('error', reject)
  })
}

describe.skipIf(process.platform === 'win32')('Code server process retirement', () => {
  // Real POSIX children ignore TERM/HUP; allow the supervisor's identity settling and KILL grace.
  it('retires its real supervisor, server and separately grouped child', async () => {
    const f = await fixture()
    const running = startCodeServerProcess(
      f.runtime,
      f.directory,
      f.env,
      new AbortController().signal,
      () => {},
      'test',
      join(f.directory, 'session.sock')
    )
    try {
      await expect(running.ready).resolves.toMatch(/^http:\/\/127\.0\.0\.1:\d+$/)
      const descendant = Number(await readFile(f.pidFile, 'utf8'))
      expect(() => process.kill(descendant, 0)).not.toThrow()
      await running.stop()
      await running.stop()
      expect(() => process.kill(running.pid!, 0)).toThrow()
      expect(() => process.kill(descendant, 0)).toThrow()
    } finally {
      try {
        await running.stop()
      } finally {
        await f.cleanup()
      }
    }
  }, 15_000)

  // EOF cleanup runs in another Node process and includes identity settling plus KILL verification.
  it('owner-pipe EOF cleans detached descendants without Electron quit hooks', async () => {
    const f = await fixture()
    const child = spawn(process.execPath, [supervisorEntry, f.runtime.entry], {
      cwd: f.directory,
      env: f.env,
      detached: true,
      stdio: ['pipe', 'pipe', 'pipe']
    })
    const exited = once(child, 'exit')
    try {
      await ready(child)
      const descendant = Number(await readFile(f.pidFile, 'utf8'))
      child.stdin!.end()
      const [code] = await exited
      expect(code).toBe(0)
      expect(() => process.kill(descendant, 0)).toThrow()
    } finally {
      child.stdin?.end()
      try {
        if (child.exitCode === null) {
          child.kill('SIGKILL')
        }
      } finally {
        await f.cleanup()
      }
    }
  }, 15_000)

  // Crash cleanup includes real ownership sampling, second-resolution identities and the KILL grace.
  it('server crash retires independently grouped descendants from their observed identities', async () => {
    const f = await fixture()
    const child = spawn(process.execPath, [supervisorEntry, f.runtime.entry], {
      cwd: f.directory,
      env: f.env,
      detached: true,
      stdio: ['pipe', 'pipe', 'pipe']
    })
    const exited = once(child, 'exit')
    try {
      await ready(child)
      const descendant = Number(await readFile(f.pidFile, 'utf8'))
      const serverPid = Number(await readFile(f.serverPidFile, 'utf8'))
      // Permit two ownership observations before simulating an external SIGKILL.
      // ast-grep-ignore: test-no-real-time-wait -- The independent supervisor uses real ps timestamps; this test intentionally waits for two ownership captures before crashing its server.
      await new Promise<void>((resolve) => setTimeout(resolve, 1_500))
      process.kill(serverPid, 'SIGKILL')
      const [code] = await exited
      expect(code).toBe(0)
      expect(() => process.kill(descendant, 0)).toThrow()
    } finally {
      child.stdin?.end()
      try {
        if (child.exitCode === null) {
          child.kill('SIGKILL')
        }
      } finally {
        await f.cleanup()
      }
    }
  }, 15_000)
})
