import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  codeServerArguments,
  codeServerEnvironment,
  prepareCodeRuntime
} from './code-server-runtime'
import runtimePin from '../../../config/code-server-runtime.json'

const directories: string[] = []
afterEach(async () => {
  await Promise.all(
    directories.splice(0).map((directory) => rm(directory, { recursive: true, force: true }))
  )
})

async function fixture() {
  const directory = await mkdtemp(join(tmpdir(), 'code-runtime-test-'))
  directories.push(directory)
  const paths = {
    runtimeDirectory: join(directory, 'runtime'),
    extensionDirectory: join(directory, 'extension'),
    profileDirectory: join(directory, 'profile'),
    supervisorEntry: join(directory, 'supervisor.cjs')
  }
  await Promise.all([
    mkdir(join(paths.runtimeDirectory, 'lib'), { recursive: true }),
    mkdir(join(paths.runtimeDirectory, 'out', 'node'), { recursive: true }),
    mkdir(paths.extensionDirectory)
  ])
  const program = join(
    paths.runtimeDirectory,
    'lib',
    process.platform === 'win32' ? 'node.exe' : 'node'
  )
  const metadata = {
    name: 'code-server',
    version: runtimePin.version,
    codeVersion: runtimePin.codeVersion,
    target: `${process.platform}-${process.arch}`
  }
  await Promise.all([
    writeFile(
      join(paths.runtimeDirectory, 'package.json'),
      JSON.stringify({ name: 'code-server', version: runtimePin.version })
    ),
    writeFile(join(paths.runtimeDirectory, 'runtime.json'), JSON.stringify(metadata)),
    writeFile(program, ''),
    writeFile(join(paths.runtimeDirectory, 'out', 'node', 'entry.js'), ''),
    writeFile(paths.supervisorEntry, ''),
    writeFile(join(paths.extensionDirectory, 'package.json'), '{}'),
    writeFile(join(paths.extensionDirectory, 'extension.cjs'), '')
  ])
  await chmod(program, 0o700)
  return { paths, metadata }
}

describe('isolated Code runtime configuration', () => {
  it('reuses the same private profile and preserves the chosen theme, user settings and backups', async () => {
    const { paths } = await fixture()
    const first = await prepareCodeRuntime(paths, '/project', false)
    const settings = join(first.userDataDirectory, 'User', 'settings.json')
    const backup = join(first.userDataDirectory, 'draft-backup')
    const userSettings = '{"editor.fontSize":18,"workbench.colorTheme":"Solarized Light"}'
    await writeFile(settings, userSettings)
    await writeFile(backup, 'unsaved draft')
    const recovered = await prepareCodeRuntime(paths, '/project', true)
    expect(recovered.userDataDirectory).toBe(first.userDataDirectory)
    expect(await readFile(settings, 'utf8')).toBe(userSettings)
    expect(await readFile(backup, 'utf8')).toBe('unsaved draft')
    const other = await prepareCodeRuntime(paths, '/other-project', true)
    expect(other.userDataDirectory).not.toBe(first.userDataDirectory)
    expect(await readFile(first.configPath, 'utf8')).toBe('{}\n')
    expect(codeServerArguments(first, '/project', 'session', '/private/socket')).toEqual(
      expect.arrayContaining([
        '--bind-addr',
        '127.0.0.1:0',
        '--auth',
        'password',
        '--config',
        first.configPath
      ])
    )
  })

  it('refuses a runtime built for another architecture before starting it', async () => {
    const { paths, metadata } = await fixture()
    await writeFile(
      join(paths.runtimeDirectory, 'runtime.json'),
      JSON.stringify({ ...metadata, target: 'other-platform' })
    )
    await expect(prepareCodeRuntime(paths, '/project', true)).rejects.toThrow('does not match')
  })

  it('drops inherited credentials, shell hooks and server routing variables', () => {
    const env = codeServerEnvironment(
      {
        HOME: '/isolated-home',
        PATH: '/usr/bin',
        PASSWORD: 'inherited',
        HASHED_PASSWORD: 'hash',
        PORT: '80',
        CODE_SERVER_HOST: '0.0.0.0',
        VSCODE_IPC_HOOK_CLI: '/other',
        NODE_OPTIONS: '--require /injection',
        OPENAI_API_KEY: 'secret',
        BASH_ENV: '/hook',
        ELECTRON_RUN_AS_NODE: '1'
      },
      'fresh-password',
      'ws://127.0.0.1:123/token',
      'session',
      '/project'
    )
    expect(env.HOME).toBe('/isolated-home')
    expect(env.PASSWORD).toBe('fresh-password')
    for (const name of [
      'HASHED_PASSWORD',
      'PORT',
      'CODE_SERVER_HOST',
      'VSCODE_IPC_HOOK_CLI',
      'NODE_OPTIONS',
      'OPENAI_API_KEY',
      'BASH_ENV',
      'ELECTRON_RUN_AS_NODE',
      'GIT_TERMINAL_PROMPT'
    ]) {
      expect(env).not.toHaveProperty(name)
    }
  })
})
