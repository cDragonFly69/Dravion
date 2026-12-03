import { afterEach, expect, it, vi } from 'vitest'
import { UpdaterSetup } from './updater-setup'
import { AUTOMATIC_INSTALL_ACTIVITY_RECHECK_MS } from './updater-state'
import type { TeamUpdateRestartInstallContext } from './team-update-restart'

const activity = vi.hoisted(() => ({ terminals: false }))

vi.mock('electron', async () => {
  const { EventEmitter } = await import('node:events')
  return {
    app: Object.assign(new EventEmitter(), { isPackaged: true, getVersion: () => '1.4.214' }),
    autoUpdater: new EventEmitter(),
    powerMonitor: new EventEmitter()
  }
})
vi.mock('../../ipc/pty/provider/kill-all', () => ({
  hasInProcessTerminalSessions: () => activity.terminals
}))
vi.mock('./updater-wsl-move-install-hold', () => ({ wslMoveInstallHold: () => null }))
vi.mock('../update-install-exit-watchdog', () => ({ disarmUpdateInstallExitWatchdog: () => {} }))
vi.mock('../mac-install/updater-mac-install', () => ({ resetMacInstallState: () => {} }))
vi.mock('./serve-supervisor-install-park', () => ({ releaseServeSupervisorPark: async () => {} }))

class ActivityUpdater extends UpdaterSetup {
  automaticUpdates = true
  workingAgents = true
  installAttempts: string[] = []

  constructor() {
    super()
    Object.assign(this, {
      currentStatus: { state: 'downloaded', version: '1.4.215' },
      availableVersion: '1.4.215',
      getAutomaticUpdates: () => this.automaticUpdates
    })
  }

  protected override hasWorkingUpdateAgents(): boolean {
    return this.workingAgents
  }

  protected override requestAutomaticInstall(): void {
    this.quitAndInstall('automatic')
  }

  protected override isRequiredTeamUpdate(): boolean {
    return true
  }

  protected override allowsCurrentTeamUpdate(): boolean {
    return true
  }

  async checkInstall(
    trigger: 'manual' | 'automatic' | 'team-policy',
    teamRestart?: TeamUpdateRestartInstallContext,
    retryTeamPolicyInstall?: () => void
  ): Promise<boolean> {
    return (
      this as unknown as {
        canProceedWithInstall(
          version: string,
          trigger: 'manual' | 'automatic' | 'team-policy',
          teamRestart: TeamUpdateRestartInstallContext | undefined,
          retryTeamPolicyInstall: (() => void) | undefined
        ): Promise<boolean>
      }
    ).canProceedWithInstall('1.4.215', trigger, teamRestart, retryTeamPolicyInstall)
  }

  checkAutomaticInstall(): Promise<boolean> {
    return this.checkInstall('automatic')
  }

  override quitAndInstall(trigger: 'manual' | 'automatic' | 'team-policy' = 'manual'): void {
    if (trigger !== 'automatic') {
      this.installAttempts.push(trigger)
      return
    }
    void this.checkAutomaticInstall().then((canInstall) => {
      if (canInstall) {
        this.installAttempts.push(trigger)
      }
    })
  }
}

afterEach(() => {
  activity.terminals = false
  vi.clearAllTimers()
  vi.useRealTimers()
})

it('keeps a downloaded update pending until local agent and terminal work is idle', async () => {
  vi.useFakeTimers()
  const updater = new ActivityUpdater()

  await expect(updater.checkAutomaticInstall()).resolves.toBe(false)
  expect(updater.getUpdateStatus()).toMatchObject({ state: 'downloaded', version: '1.4.215' })
  expect(updater.installAttempts).toEqual([])

  updater.workingAgents = false
  activity.terminals = true
  await vi.advanceTimersByTimeAsync(AUTOMATIC_INSTALL_ACTIVITY_RECHECK_MS)
  expect(updater.installAttempts).toEqual([])

  activity.terminals = false
  await expect(updater.checkAutomaticInstall()).resolves.toBe(true)
  await vi.advanceTimersByTimeAsync(AUTOMATIC_INSTALL_ACTIVITY_RECHECK_MS)
  expect(updater.installAttempts).toEqual(['automatic'])
})

it('drops the deferred restart when automatic updates are turned off', async () => {
  vi.useFakeTimers()
  const updater = new ActivityUpdater()

  await expect(updater.checkAutomaticInstall()).resolves.toBe(false)
  updater.automaticUpdates = false
  await vi.advanceTimersByTimeAsync(AUTOMATIC_INSTALL_ACTIVITY_RECHECK_MS)

  expect(updater.installAttempts).toEqual([])
})

it('keeps manual installation available while local work is active', async () => {
  const updater = new ActivityUpdater()

  await expect(updater.checkInstall('manual')).resolves.toBe(true)
})

it('defers a required policy install when work starts after the controller check', async () => {
  const updater = new ActivityUpdater()
  updater.automaticUpdates = false
  updater.workingAgents = true
  const retryTeamPolicyInstall = vi.fn()
  const deferredRetries: (() => void)[] = []
  const teamRestart: TeamUpdateRestartInstallContext = {
    isCurrent: () => true,
    retry: vi.fn(),
    recordAttempt: async () => true,
    deferForActivity: async (retry) => {
      deferredRetries.push(retry)
    }
  }

  await expect(
    updater.checkInstall('team-policy', teamRestart, retryTeamPolicyInstall)
  ).resolves.toBe(false)
  expect(updater.getUpdateStatus()).toMatchObject({ state: 'downloaded', version: '1.4.215' })
  expect(deferredRetries).toEqual([retryTeamPolicyInstall])
})
