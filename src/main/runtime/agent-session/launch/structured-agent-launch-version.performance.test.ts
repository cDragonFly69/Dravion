import { resolve } from 'node:path'
import type * as fs from 'node:fs/promises'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  AgentCliVersionInput,
  AgentCliVersionReader
} from '../../../agent-launch/preflight/agent-cli-version-probe'
import { retireAtRestCommandContext } from '../../../native-chat/agent-session-wire/options/at-rest-command-context'
import { createStructuredLaunchVersionReader } from './structured-agent-launch-version'

const files = vi.hoisted(() => new Map<string, { revision: bigint; target?: string }>())

vi.mock('node:fs/promises', async (original) => ({
  ...(await original<typeof fs>()),
  realpath: async (path: string) => {
    const file = files.get(path)
    if (!file) {
      throw new Error('ENOENT')
    }
    return file.target ?? path
  },
  stat: async (path: string) => {
    const file = files.get(path)
    if (!file) {
      throw new Error('ENOENT')
    }
    return {
      dev: 1n,
      ino: file.revision,
      size: 100n,
      mtimeNs: file.revision,
      ctimeNs: file.revision,
      isFile: () => true
    }
  }
}))

const program = resolve('fixture-agent')
const input: AgentCliVersionInput = {
  program,
  cwd: resolve('fixture-project'),
  env: { CODEX_HOME: resolve('fixture-account-a') }
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(0)
  files.set(program, { revision: 1n })
})

afterEach(() => {
  files.clear()
  vi.useRealTimers()
})

// 2026-11-27 first-message latency: admission and createSupport spawned the same CLI twice.
describe('structured launch version probe work', () => {
  it('coalesces concurrent admission and retains a successful version for five seconds', async () => {
    const entered = Promise.withResolvers<void>()
    const answer = Promise.withResolvers<{ version: string }>()
    const probe = vi.fn<AgentCliVersionReader>(() => {
      entered.resolve()
      return answer.promise
    })
    const read = createStructuredLaunchVersionReader(probe)
    const burst = Array.from({ length: 8 }, () => read(input))
    await entered.promise
    expect(probe).toHaveBeenCalledTimes(1)
    answer.resolve({ version: '2.1.332' })
    expect(await Promise.all(burst)).toEqual(
      Array.from({ length: 8 }, () => ({ version: '2.1.332' }))
    )
    vi.setSystemTime(4_999)
    expect(await read(input)).toEqual({ version: '2.1.332' })
    expect(probe).toHaveBeenCalledTimes(1)
    vi.setSystemTime(5_000)
    await read(input)
    expect(probe).toHaveBeenCalledTimes(2)
  })

  it('retries unknown, missing and rejected reads instead of retaining failures', async () => {
    const probe = vi
      .fn<AgentCliVersionReader>()
      .mockResolvedValueOnce({ version: null })
      .mockResolvedValueOnce({ version: null, started: false })
      .mockRejectedValueOnce(new Error('probe interrupted'))
      .mockResolvedValue({ version: '0.172.0' })
    const read = createStructuredLaunchVersionReader(probe)
    expect(await read(input)).toEqual({ version: null })
    expect(await read(input)).toEqual({ version: null, started: false })
    await expect(read(input)).rejects.toThrow('probe interrupted')
    expect(await read(input)).toEqual({ version: '0.172.0' })
    await read(input)
    expect(probe).toHaveBeenCalledTimes(4)
  })

  it('separates directories, account environments, prefixes and changing executable files', async () => {
    const probe = vi.fn<AgentCliVersionReader>(async () => ({ version: '2.1.332' }))
    const read = createStructuredLaunchVersionReader(probe)
    await read(input)
    await read({ ...input, cwd: resolve('fixture-other-project') })
    await read({ ...input, env: { CODEX_HOME: resolve('fixture-account-b') } })
    await read({ ...input, prefixArgs: ['--profile', 'other'] })
    files.set(program, { revision: 2n })
    await read(input)
    const replacement = resolve('fixture-agent-updated')
    files.set(replacement, { revision: 3n })
    files.set(program, { revision: 2n, target: replacement })
    probe.mockResolvedValue({ version: '2.1.333' })
    expect(await read(input)).toEqual({ version: '2.1.333' })
    const script = resolve('fixture-cli.mjs')
    files.set(script, { revision: 1n })
    await read({ ...input, prefixArgs: [script] })
    files.set(script, { revision: 2n })
    await read({ ...input, prefixArgs: [script] })
    expect(probe).toHaveBeenCalledTimes(8)
  })

  it('does not join an obsolete probe after a settings or explicit refresh revision', async () => {
    const entered = Promise.withResolvers<void>()
    const old = Promise.withResolvers<{ version: string }>()
    const probe = vi
      .fn<AgentCliVersionReader>()
      .mockImplementationOnce(() => {
        entered.resolve()
        return old.promise
      })
      .mockResolvedValue({ version: '0.173.0' })
    const read = createStructuredLaunchVersionReader(probe)
    const first = read(input)
    await entered.promise
    retireAtRestCommandContext()
    expect(await read(input)).toEqual({ version: '0.173.0' })
    old.resolve({ version: '0.172.0' })
    await first
    expect(await read(input)).toEqual({ version: '0.173.0' })
    expect(probe).toHaveBeenCalledTimes(2)
  })

  it('keeps independent cancellation, custom deadlines and unproven programs uncached', async () => {
    const probe = vi.fn<AgentCliVersionReader>(async () => ({ version: '2.1.332' }))
    const read = createStructuredLaunchVersionReader(probe)
    const operation = { signal: new AbortController().signal }
    await Promise.all([read({ ...input, operation }), read({ ...input, operation })])
    await read({ ...input, timeoutMs: 1_000 })
    await read({ ...input, timeoutMs: 1_000 })
    files.delete(program)
    await read(input)
    await read(input)
    expect(probe).toHaveBeenCalledTimes(6)
  })
})
