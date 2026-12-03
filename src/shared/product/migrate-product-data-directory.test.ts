import { afterEach, describe, expect, it } from 'vitest'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  writeFileSync
} from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { removeTreeSync } from '../file-write/windows-transient-lock-removal'
import { migrateLegacyUserDataDirectory } from './migrate-product-data-directory'

const roots: string[] = []

function appDataDirectory(): string {
  const path = mkdtempSync(join(tmpdir(), 'tavro-user-data-migration-'))
  roots.push(path)
  return path
}

afterEach(() => {
  for (const root of roots.splice(0)) {
    removeTreeSync(root)
  }
})

describe('Tavro user-data directory migration', () => {
  it('moves legacy data before startup selects the Tavro path and leaves a readable alias', () => {
    const appDataPath = appDataDirectory()
    const oldDirectory = join(appDataPath, 'Dravion')
    mkdirSync(oldDirectory)
    writeFileSync(join(oldDirectory, 'accounts.json'), '{"account":"retained"}')

    const target = migrateLegacyUserDataDirectory({
      appDataPath,
      directoryName: 'Tavro',
      legacyDirectoryNames: ['Dravion', 'orca'],
      platform: process.platform
    })

    expect(readFileSync(join(target, 'accounts.json'), 'utf-8')).toBe('{"account":"retained"}')
    expect(realpathSync(oldDirectory)).toBe(realpathSync(target))
    expect(readFileSync(join(oldDirectory, 'accounts.json'), 'utf-8')).toBe(
      '{"account":"retained"}'
    )
  })

  it('refuses to merge competing user data instead of replacing either directory', () => {
    const appDataPath = appDataDirectory()
    const target = join(appDataPath, 'Tavro')
    const oldDirectory = join(appDataPath, 'Dravion')
    mkdirSync(target)
    mkdirSync(oldDirectory)
    writeFileSync(join(target, 'settings.json'), '{"theme":"new"}')
    writeFileSync(join(oldDirectory, 'settings.json'), '{"theme":"old"}')

    expect(() =>
      migrateLegacyUserDataDirectory({
        appDataPath,
        directoryName: 'Tavro',
        legacyDirectoryNames: ['Dravion', 'orca'],
        platform: process.platform
      })
    ).toThrow('both')
    expect(readFileSync(join(target, 'settings.json'), 'utf-8')).toBe('{"theme":"new"}')
    expect(readFileSync(join(oldDirectory, 'settings.json'), 'utf-8')).toBe('{"theme":"old"}')
    expect(existsSync(oldDirectory)).toBe(true)
  })
})
