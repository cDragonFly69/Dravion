import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import {
  resolveForkedChildEntryPath,
  resolveForkedChildEntryPathAsync
} from './forked-child-entry-path'

const entry = 'code-server-supervisor-entry.js'
const appPath = join('test', 'app')

describe('forked child entry layout', () => {
  it('uses the adjacent entry for both sync and async development lookup', async () => {
    const adjacent = join(appPath, entry)
    const accessPath = vi.fn(async () => {})
    const pathExists = vi.fn(() => true)
    expect(resolveForkedChildEntryPath(entry, appPath, false, pathExists)).toBe(adjacent)
    await expect(resolveForkedChildEntryPathAsync(entry, appPath, false, accessPath)).resolves.toBe(
      adjacent
    )
    expect(accessPath).toHaveBeenCalledExactlyOnceWith(adjacent)
    expect(pathExists).toHaveBeenCalledExactlyOnceWith(adjacent)
  })

  it.each(['ENOENT', 'ENOTDIR'])(
    'uses the nested build entry when the adjacent candidate is absent (%s)',
    async (code) => {
      const accessPath = vi.fn(async () => {
        throw Object.assign(new Error('missing entry'), { code })
      })
      const expected = join(appPath, 'out', 'main', entry)
      expect(resolveForkedChildEntryPath(entry, appPath, false, () => false)).toBe(expected)
      await expect(
        resolveForkedChildEntryPathAsync(entry, appPath, false, accessPath)
      ).resolves.toBe(expected)
    }
  )

  it('resolves the unpacked asar entry without probing inside the archive', async () => {
    const archive = join(appPath, 'app.asar')
    const expected = join(appPath, 'app.asar.unpacked', 'out', 'main', entry)
    const accessPath = vi.fn(async () => {})
    const pathExists = vi.fn(() => true)
    expect(resolveForkedChildEntryPath(entry, archive, true, pathExists)).toBe(expected)
    await expect(resolveForkedChildEntryPathAsync(entry, archive, true, accessPath)).resolves.toBe(
      expected
    )
    expect(accessPath).not.toHaveBeenCalled()
    expect(pathExists).not.toHaveBeenCalled()
  })

  it.each(['EACCES', 'EIO'])(
    'preserves %s instead of treating it as a missing entry',
    async (code) => {
      const error = Object.assign(new Error('entry unavailable'), { code })
      await expect(
        resolveForkedChildEntryPathAsync(entry, appPath, false, async () => {
          throw error
        })
      ).rejects.toBe(error)
    }
  )
})
