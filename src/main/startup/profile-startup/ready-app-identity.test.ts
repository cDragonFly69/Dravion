import { describe, expect, it, vi } from 'vitest'
import { join } from 'node:path'
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { configurePackagedUserDataPath, configureReadyAppIdentity } from './ready-app-identity'
import { getDevInstanceIdentity } from './dev-instance-identity'

const options = {
  platform: 'darwin' as const,
  e2eUserDataDir: undefined,
  execPath: '/test/electron'
}
function fixture(isPackaged = true, explicitPath = false) {
  const appDataPath = mkdtempSync(join(tmpdir(), 'tavro-app-identity-'))
  return {
    isPackaged,
    appDataPath,
    getPath: vi.fn(() => appDataPath),
    setPath: vi.fn(),
    setName: vi.fn(),
    setAppUserModelId: vi.fn(),
    commandLine: { hasSwitch: vi.fn(() => explicitPath) }
  }
}

describe('packaged data path and ready product identity', () => {
  it('migrates the packaged profile before selecting the Tavro directory', () => {
    const app = fixture()
    const oldPath = join(app.appDataPath, 'Dravion')
    mkdirSync(oldPath)
    writeFileSync(join(oldPath, 'profile.db'), 'kept')
    try {
      configurePackagedUserDataPath(app, options)
      expect(app.setPath).toHaveBeenCalledWith('userData', join(app.appDataPath, 'Tavro'))
      expect(existsSync(join(app.appDataPath, 'Tavro', 'profile.db'))).toBe(true)
    } finally {
      rmSync(app.appDataPath, { recursive: true, force: true })
    }
  })
  it('retains existing browser partitions before applying the new display name', () => {
    const app = fixture()
    try {
      configurePackagedUserDataPath(app, options)
      configureReadyAppIdentity(app, getDevInstanceIdentity(false), options)
      expect(app.setPath).toHaveBeenCalledWith('userData', join(app.appDataPath, 'Tavro'))
      expect(app.setName).toHaveBeenCalledWith('Tavro')
      expect(app.setPath.mock.invocationCallOrder[0]).toBeLessThan(
        app.setName.mock.invocationCallOrder[0]
      )
    } finally {
      rmSync(app.appDataPath, { recursive: true, force: true })
    }
  })
  it.each([
    { isPackaged: false, explicitPath: false, e2e: undefined },
    { isPackaged: true, explicitPath: true, e2e: undefined },
    { isPackaged: true, explicitPath: false, e2e: '/isolated/profile' }
  ])(
    'preserves development and explicitly isolated profiles: %j',
    ({ isPackaged, explicitPath, e2e }) => {
      const app = fixture(isPackaged, explicitPath)
      try {
        configurePackagedUserDataPath(app, {
          ...options,
          e2eUserDataDir: e2e
        })
        configureReadyAppIdentity(app, getDevInstanceIdentity(!isPackaged), options)
        expect(app.setPath).not.toHaveBeenCalled()
        expect(app.setName).toHaveBeenCalledWith(isPackaged ? 'Tavro' : 'Tavro Dev')
      } finally {
        rmSync(app.appDataPath, { recursive: true, force: true })
      }
    }
  )
  it.each([true, false])('preserves the Windows application identity (packaged=%s)', (packaged) => {
    const app = fixture(packaged)
    try {
      configureReadyAppIdentity(app, getDevInstanceIdentity(!packaged), {
        ...options,
        platform: 'win32'
      })
      expect(app.setAppUserModelId).toHaveBeenCalledWith(
        packaged ? 'com.stablyai.tavro' : options.execPath
      )
    } finally {
      rmSync(app.appDataPath, { recursive: true, force: true })
    }
  })
  it('fails before modifying any identity if startup identity is absent', () => {
    const app = fixture()
    try {
      expect(() => configureReadyAppIdentity(app, null, options)).toThrow(
        'Development identity is unavailable'
      )
      expect(app.setName).not.toHaveBeenCalled()
      expect(app.setPath).not.toHaveBeenCalled()
    } finally {
      rmSync(app.appDataPath, { recursive: true, force: true })
    }
  })
})
