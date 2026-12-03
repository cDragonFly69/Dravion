import { expect, it, vi } from 'vitest'
import { runProcess } from '@tavro/process-host'
import { runCodeExtensionCli } from './code-server-extension-cli'
import type { PreparedCodeRuntime } from './code-server-runtime'

vi.mock('@tavro/process-host', () => ({ runProcess: vi.fn() }))

it('rejects a timed-out installation even when the process reports exit code zero', async () => {
  vi.mocked(runProcess).mockResolvedValue({
    code: 0,
    signal: null,
    timedOut: true,
    stdout: 'Installing extensions…',
    stderr: ''
  })
  const runtime: PreparedCodeRuntime = {
    program: '/fixture/node',
    entry: '/fixture/entry.js',
    supervisorEntry: '/fixture/supervisor.js',
    configPath: '/fixture/config.yaml',
    userDataDirectory: '/fixture/user-data',
    extensionsDirectory: '/fixture/extensions'
  }
  await expect(
    runCodeExtensionCli(
      runtime,
      ['--install-extension', 'fixture.extension@1.0.0'],
      new AbortController().signal
    )
  ).rejects.toThrow('timed out')
})
