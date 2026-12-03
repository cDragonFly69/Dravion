import {
  access,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  symlink,
  utimes,
  writeFile
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { runProcess } from '@tavro/process-host'
import type {
  SystemEnvironmentChange,
  SystemEnvironmentPreferences,
  SystemEnvironmentSnapshot,
  SystemPreferenceKey,
  SystemPreferenceValue
} from '../../shared/agent-environment/agent-environment-types'
import { withManagedHookInstallLock } from '../agent-hooks/installation/locking/managed-hook-install-lock'
import {
  SystemEnvironmentWriteError,
  type SystemEnvironmentAdapter
} from './system-environment-adapter'
import { SystemEnvironmentTransaction } from './system-environment-transaction'
import {
  buildMacSystemEnvironmentWriteGuard,
  type SystemEnvironmentWriteGuard
} from './system-environment-write-guard'

const INITIAL: SystemEnvironmentPreferences = { timezone: 'Etc/UTC', locale: null, languages: null }
const CHANGES: SystemEnvironmentChange[] = [
  { key: 'timezone', before: 'Etc/UTC', after: 'Asia/Tokyo' },
  { key: 'locale', before: null, after: 'ja_JP' },
  { key: 'languages', before: null, after: ['ja-JP', 'en-US'] }
]

class MemorySystem implements SystemEnvironmentAdapter {
  preferences: SystemEnvironmentPreferences = structuredClone(INITIAL)
  failure: SystemPreferenceKey | null = null
  failureError?: Error
  omitWrite = false
  beforeWrite?: (guard?: SystemEnvironmentWriteGuard) => Promise<void>

  async read(): Promise<SystemEnvironmentSnapshot> {
    return {
      platform: 'darwin',
      configurable: true,
      preferences: structuredClone(this.preferences),
      effectiveLocale: this.preferences.locale,
      effectiveLanguages: [...(this.preferences.languages ?? [])],
      locationServices: 'disabled'
    }
  }

  async write(
    key: SystemPreferenceKey,
    value: SystemPreferenceValue,
    guard?: SystemEnvironmentWriteGuard
  ): Promise<void> {
    await this.beforeWrite?.(guard)
    if (this.failure === key) {
      throw this.failureError ?? new Error('External output must not escape: private-data')
    }
    if (!this.omitWrite) {
      this.preferences = { ...this.preferences, [key]: structuredClone(value) }
    }
  }
}

describe('system environment ownership and persistent recovery', () => {
  let directory: string
  let journalPath: string
  let system: MemorySystem

  function transaction(
    host = 'test-host',
    adapter: SystemEnvironmentAdapter = system
  ): SystemEnvironmentTransaction {
    return new SystemEnvironmentTransaction({
      adapter,
      journalPath,
      hostIdentity: async () => host
    })
  }

  beforeEach(async () => {
    directory = await mkdtemp(join(await realpath(tmpdir()), 'tavro-system-environment-'))
    journalPath = join(directory, 'restore.json')
    system = new MemorySystem()
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  it('persists exact original values before writing and restores absent preferences after restart', async () => {
    system.beforeWrite = async () => {
      const envelope = JSON.parse(await readFile(journalPath, 'utf8'))
      expect(envelope.record.phase).toBe('prepared')
      expect(envelope.record.changes).toEqual([
        { key: 'timezone', before: 'Etc/UTC', after: 'Asia/Tokyo' },
        { key: 'locale', before: null, after: 'ja_JP' },
        { key: 'languages', before: null, after: ['ja-JP', 'en-US'] }
      ])
    }
    const applied = await transaction().apply('claude', CHANGES)
    expect(applied.phase).toBe('applied')
    expect(system.preferences).toEqual({
      timezone: 'Asia/Tokyo',
      locale: 'ja_JP',
      languages: ['ja-JP', 'en-US']
    })
    system.beforeWrite = undefined
    expect((await transaction().status())?.agent).toBe('claude')
    await transaction().restore(applied.id)
    expect(system.preferences).toEqual({ timezone: 'Etc/UTC', locale: null, languages: null })
    await expect(access(journalPath)).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('rejects a stale plan before creating a journal or changing any system field', async () => {
    system.preferences = { ...system.preferences, locale: 'en_GB' }
    await expect(transaction().apply('codex', CHANGES)).rejects.toThrow('changed since')
    expect(system.preferences).toEqual({ timezone: 'Etc/UTC', locale: 'en_GB', languages: null })
    await expect(access(journalPath)).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('does not let a second agent replace the common restore record', async () => {
    const results = await Promise.allSettled([
      transaction().apply('claude', CHANGES),
      transaction().apply('gemini', CHANGES)
    ])
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1)
    const record = await transaction().status()
    expect(record?.changes).toEqual(CHANGES)
    await transaction().restore(record!.id)
    expect(system.preferences).toEqual(INITIAL)
  })

  it('keeps an active authorization owner even when its lock mtime is old', async () => {
    let releaseWrite!: () => void
    let announcePrepared!: () => void
    const release = new Promise<void>((resolve) => {
      releaseWrite = resolve
    })
    const prepared = new Promise<void>((resolve) => {
      announcePrepared = resolve
    })
    system.beforeWrite = async () => {
      announcePrepared()
      await release
    }
    const pending = transaction().apply('claude', CHANGES)
    await Promise.race([prepared, pending])
    try {
      const lockPath = join(dirname(journalPath), '.tavro', 'managed-hook-install.lock')
      await utimes(lockPath, new Date(0), new Date(0))
      const contender = new SystemEnvironmentTransaction({
        adapter: system,
        journalPath,
        hostIdentity: async () => 'test-host',
        lock: (path, host, operation) =>
          withManagedHookInstallLock(dirname(path), undefined, operation, host, {
            waitTimeoutMs: 100
          })
      })
      await expect(contender.apply('codex', CHANGES)).rejects.toThrow('Timed out waiting')
    } finally {
      releaseWrite()
    }
    expect((await pending).phase).toBe('applied')
    system.beforeWrite = undefined
  })

  it('recovers a prepared transaction after a partial apply failure without exposing external output', async () => {
    system.failure = 'locale'
    await expect(transaction().apply('codex', CHANGES)).rejects.toThrow(
      'Could not write system locale; the restore record was preserved'
    )
    const recovered = await transaction().status()
    expect(recovered?.phase).toBe('prepared')
    expect(system.preferences).toEqual({ timezone: 'Asia/Tokyo', locale: null, languages: null })
    system.failure = null
    await transaction().restore(recovered!.id)
    expect(system.preferences).toEqual(INITIAL)
    expect(await transaction().status()).toBeNull()
  })

  it('restores independent fields after a failure and resumes remaining fields after restart', async () => {
    const applied = await transaction().apply('gemini', CHANGES)
    system.failure = 'timezone'
    await expect(transaction().restore(applied.id)).rejects.toThrow(
      'Could not restore system timezone'
    )
    expect(system.preferences).toEqual({ timezone: 'Asia/Tokyo', locale: null, languages: null })
    expect((await transaction().status())?.phase).toBe('restoring')
    system.failure = null
    await transaction().restore(applied.id)
    expect(system.preferences).toEqual(INITIAL)
    expect(await transaction().status()).toBeNull()
  })

  it('retains the restore record and cancellation reason when administrator authorization is cancelled', async () => {
    const applied = await transaction().apply('codex', CHANGES)
    system.failure = 'timezone'
    system.failureError = new SystemEnvironmentWriteError('timezone', true)
    await expect(transaction().restore(applied.id)).rejects.toThrow('authorization was cancelled')
    expect(system.preferences).toEqual({ timezone: 'Asia/Tokyo', locale: null, languages: null })
    expect((await transaction().status())?.phase).toBe('restoring')
  })

  it.skipIf(process.platform !== 'darwin')(
    'refuses delayed authorization after lock loss and rejects another process identity',
    async () => {
      let captured!: SystemEnvironmentWriteGuard
      const outcomes: { code: number | null; stdout: string }[] = []
      const executeGuard = (guard: SystemEnvironmentWriteGuard) =>
        runProcess({
          program: '/bin/sh',
          args: ['-c', `${buildMacSystemEnvironmentWriteGuard(guard)}\nprintf 'authorized'`],
          timeoutMs: 5_000,
          maxOutputBytes: 1024,
          killOnOutputLimit: true
        })
      system.beforeWrite = async (guard) => {
        if (!guard) {
          throw new Error('Missing transaction guard')
        }
        captured = guard
        const valid = await executeGuard(guard)
        outcomes.push({ code: valid.code, stdout: valid.stdout })
        const reusedPid = await executeGuard({
          ...guard,
          parent: { ...guard.parent, identity: `${guard.parent.identity}-another-process` }
        })
        outcomes.push({ code: reusedPid.code, stdout: reusedPid.stdout })
        const absentParent = await executeGuard({
          ...guard,
          parent: { ...guard.parent, pid: 2147483647 }
        })
        outcomes.push({ code: absentParent.code, stdout: absentParent.stdout })
      }
      system.failure = 'timezone'
      await expect(transaction().apply('codex', CHANGES)).rejects.toThrow(
        'Could not write system timezone'
      )
      expect(outcomes).toEqual([
        { code: 0, stdout: 'authorized' },
        { code: 75, stdout: '' },
        { code: 75, stdout: '' }
      ])
      const orphaned = await executeGuard(captured)
      expect(orphaned.code).toBe(75)
      expect(orphaned.stdout).toBe('')
      expect(system.preferences).toEqual(INITIAL)
      expect((await transaction().status())?.phase).toBe('prepared')
    }
  )

  it('preserves later user edits while restoring the other fields and retaining conflicts', async () => {
    const applied = await transaction().apply('claude', CHANGES)
    system.preferences = { ...system.preferences, timezone: 'Europe/Paris' }
    await expect(transaction().restore(applied.id)).rejects.toThrow(
      'changed after configuration: timezone'
    )
    expect(system.preferences).toEqual({ timezone: 'Europe/Paris', locale: null, languages: null })
    expect((await transaction().status())?.conflicts).toEqual(['timezone'])
    expect(JSON.parse(await readFile(journalPath, 'utf8')).record.conflicts).toEqual(['timezone'])
    system.preferences = { ...system.preferences, timezone: 'Etc/UTC' }
    await transaction().restore(applied.id)
    expect(await transaction().status()).toBeNull()
  })

  it('does not call an unverified no-op write a success', async () => {
    system.omitWrite = true
    await expect(transaction().apply('codex', CHANGES)).rejects.toThrow(
      'Could not verify system timezone'
    )
    const record = await transaction().status()
    expect(record?.phase).toBe('prepared')
    expect(system.preferences).toEqual(INITIAL)
    await transaction().restore(record!.id)
    expect(await transaction().status()).toBeNull()
  })

  it('refuses another host before reading or changing its system', async () => {
    const record = await transaction().apply('claude', CHANGES)
    const cannotRead: SystemEnvironmentAdapter = {
      async read() {
        throw new Error('Wrong host system was read')
      },
      async write() {
        throw new Error('Wrong host system was changed')
      }
    }
    const foreign = transaction('another-host', cannotRead)
    await expect(foreign.status()).rejects.toThrow('belongs to another host')
    await expect(foreign.apply('codex', CHANGES)).rejects.toThrow('belongs to another host')
    await expect(foreign.restore(record.id)).rejects.toThrow('belongs to another host')
    expect((await transaction().status())?.id).toBe(record.id)
  })

  it('returns no record without reading system preferences or creating a host identity', async () => {
    const empty = new SystemEnvironmentTransaction({
      journalPath,
      hostIdentity: async () => {
        throw new Error('Host identity was read')
      },
      adapter: {
        async read() {
          throw new Error('System was read')
        },
        async write() {
          throw new Error('System was changed')
        }
      }
    })
    expect(await empty.status()).toBeNull()
  })

  it.each([
    { label: 'malformed JSON', content: '{' },
    { label: 'oversized data', content: 'x'.repeat(16 * 1024 + 1) },
    { label: 'unknown version', content: '{"version":7,"record":{}}' }
  ])('preserves $label records instead of treating them as absent', async ({ content }) => {
    await writeFile(journalPath, content)
    await expect(transaction().status()).rejects.toThrow('restore record')
    await expect(transaction().apply('claude', CHANGES)).rejects.toThrow('restore record')
    expect(await readFile(journalPath, 'utf8')).toBe(content)
    expect(system.preferences).toEqual(INITIAL)
  })

  it.skipIf(process.platform === 'win32')('refuses journal and ancestor symlinks', async () => {
    const target = join(directory, 'target.json')
    await writeFile(target, 'unchanged')
    await symlink(target, journalPath)
    await expect(transaction().apply('claude', CHANGES)).rejects.toThrow('regular')
    expect(await readFile(target, 'utf8')).toBe('unchanged')
    await rm(journalPath)
    const realDirectory = join(directory, 'real')
    await mkdir(realDirectory)
    const linkedDirectory = join(directory, 'linked')
    await symlink(realDirectory, linkedDirectory, 'dir')
    journalPath = join(linkedDirectory, 'restore.json')
    await expect(transaction().apply('claude', CHANGES)).rejects.toThrow('symbolic links')
    await expect(access(join(realDirectory, 'restore.json'))).rejects.toMatchObject({
      code: 'ENOENT'
    })
  })

  it('rejects unrecoverable or duplicate changes without a write', async () => {
    await expect(
      transaction().apply('claude', [{ key: 'timezone', before: null, after: 'Asia/Tokyo' }])
    ).rejects.toThrow('Invalid system timezone')
    await expect(transaction().apply('claude', [CHANGES[0], CHANGES[0]])).rejects.toThrow(
      'Invalid system environment changes'
    )
    await expect(
      transaction().apply('claude', [
        { key: 'locale', before: null, after: 'en_US;$(touch /tmp/example)' }
      ])
    ).rejects.toThrow('Invalid system locale')
    expect(system.preferences).toEqual(INITIAL)
    await expect(access(journalPath)).rejects.toMatchObject({ code: 'ENOENT' })
  })
})
