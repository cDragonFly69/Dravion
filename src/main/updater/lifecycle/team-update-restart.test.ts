import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import type { TeamUpdateRestart } from '../../../shared/updater/update-status-types'
import {
  TeamUpdateRestartController,
  type TeamUpdateRestartInstallContext
} from './team-update-restart'
import { TeamUpdateRestartRecordStore } from './team-update-restart-record'
import { AUTOMATIC_INSTALL_ACTIVITY_RECHECK_MS } from './updater-state'

it('preserves the deadline and allows only one retry in a new launch for the same verified release', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'tavro-team-restart-'))
  const controllers: TeamUpdateRestartController[] = []
  const notices: TeamUpdateRestart[] = []
  const launch = () => {
    const controller = new TeamUpdateRestartController({
      scope: () => ({ file: join(directory, 'update.json'), accountId: 'account' }),
      deadlineHours: () => 24,
      hasWorkingActivity: () => false,
      publish: (_version, status) => notices.push(status),
      install: () => {
        throw new Error('The deadline is still in the future')
      }
    })
    controllers.push(controller)
    return controller
  }
  try {
    const first = launch()
    await first.verified('2.0.0', '1.0.0')
    const deadlineAt = notices.at(-1)?.deadlineAt
    await first.snooze()
    expect(notices.at(-1)).toEqual({ phase: 'snoozed', deadlineAt })
    expect(await first.recordAttempt('2.0.0', true)).toBe(true)
    expect(await first.recordAttempt('2.0.0', true)).toBe(false)
    first.cancel()

    const retry = launch()
    await retry.verified('2.0.0', '1.0.0')
    expect(notices.at(-1)).toEqual({ phase: 'snoozed', deadlineAt })
    expect(await retry.recordAttempt('2.0.0', true)).toBe(true)
    retry.cancel()

    const exhausted = launch()
    await exhausted.verified('2.0.0', '1.0.0')
    expect(notices.at(-1)).toEqual({ phase: 'manual', deadlineAt })
    expect(await exhausted.recordAttempt('2.0.0', true)).toBe(false)
  } finally {
    for (const controller of controllers) {
      controller.cancel()
    }
    await rm(directory, { recursive: true, force: true })
  }
})

it('keeps an overdue restart bound to its original profile through native handoff', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'tavro-team-restart-'))
  const original = { file: join(directory, 'original', 'update.json'), accountId: 'account' }
  const otherProfile = { file: join(directory, 'other', 'update.json'), accountId: 'account' }
  let scope = original
  const pendingInstalls: { isCurrent: () => boolean }[] = []
  const controller = new TeamUpdateRestartController({
    scope: () => scope,
    deadlineHours: () => 1,
    hasWorkingActivity: () => false,
    publish: () => {},
    install: (context) => pendingInstalls.push(context)
  })
  try {
    await new TeamUpdateRestartRecordStore(original.file).write({
      accountId: original.accountId,
      runningVersion: '1.0.0',
      version: '2.0.0',
      downloadedAt: 1,
      countdownStartedAt: 3_600_001,
      installAttempts: 0
    })
    await controller.verified('2.0.0', '1.0.0')
    expect(pendingInstalls[0].isCurrent()).toBe(true)
    scope = otherProfile
    expect(pendingInstalls[0].isCurrent()).toBe(false)
    controller.cancel()
    await controller.verified('2.0.0', '1.0.0')
    expect(pendingInstalls).toHaveLength(1)
    scope = original
    expect(pendingInstalls[0].isCurrent()).toBe(false)
  } finally {
    controller.cancel()
    await rm(directory, { recursive: true, force: true })
  }
})

it('keeps a required restart pending until local work is idle, without a forced cutoff', async () => {
  vi.useFakeTimers()
  vi.setSystemTime(10_000_000)
  const directory = await mkdtemp(join(tmpdir(), 'tavro-team-restart-'))
  let working = true
  let installAttempts = 0
  const notices: TeamUpdateRestart[] = []
  const controller = new TeamUpdateRestartController({
    scope: () => ({ file: join(directory, 'update.json'), accountId: 'account' }),
    deadlineHours: () => 1,
    hasWorkingActivity: () => working,
    publish: (_version, status) => notices.push(status),
    install: () => installAttempts++
  })
  try {
    await new TeamUpdateRestartRecordStore(join(directory, 'update.json')).write({
      accountId: 'account',
      runningVersion: '1.0.0',
      version: '2.0.0',
      downloadedAt: 1,
      countdownStartedAt: 3_600_001,
      installAttempts: 0
    })
    await controller.verified('2.0.0', '1.0.0')

    expect(notices.at(-1)).toEqual({ phase: 'waiting-for-activity', deadlineAt: 3_600_001 })
    await vi.advanceTimersByTimeAsync(2 * 60 * 60 * 1000 + AUTOMATIC_INSTALL_ACTIVITY_RECHECK_MS)
    expect(installAttempts).toBe(0)

    working = false
    await vi.advanceTimersByTimeAsync(AUTOMATIC_INSTALL_ACTIVITY_RECHECK_MS)
    expect(installAttempts).toBe(1)
  } finally {
    controller.cancel()
    vi.useRealTimers()
    await rm(directory, { recursive: true, force: true })
  }
})

it('resumes the same required install only after work is idle and the profile is still current', async () => {
  vi.useFakeTimers()
  vi.setSystemTime(10_000_000)
  const directory = await mkdtemp(join(tmpdir(), 'tavro-team-restart-'))
  const original = { file: join(directory, 'original', 'update.json'), accountId: 'account' }
  const otherProfile = { file: join(directory, 'other', 'update.json'), accountId: 'account' }
  let scope = original
  let working = false
  let context: TeamUpdateRestartInstallContext | undefined
  const retry = vi.fn()
  const notices: TeamUpdateRestart[] = []
  const controller = new TeamUpdateRestartController({
    scope: () => scope,
    deadlineHours: () => 1,
    hasWorkingActivity: () => working,
    publish: (_version, status) => notices.push(status),
    install: (installContext) => {
      context = installContext
    }
  })
  try {
    await new TeamUpdateRestartRecordStore(original.file).write({
      accountId: original.accountId,
      runningVersion: '1.0.0',
      version: '2.0.0',
      downloadedAt: 1,
      countdownStartedAt: 3_600_001,
      installAttempts: 0
    })
    await controller.verified('2.0.0', '1.0.0')

    const installContext = context
    expect(installContext).toBeDefined()
    if (!installContext) {
      throw new Error('Required restart did not reach its install gate')
    }
    working = true
    expect(await installContext.recordAttempt()).toBe(true)
    await installContext.deferForActivity(retry)
    expect(notices.at(-1)?.phase).toBe('waiting-for-activity')
    expect((await new TeamUpdateRestartRecordStore(original.file).read())?.installAttempts).toBe(0)
    await vi.advanceTimersByTimeAsync(AUTOMATIC_INSTALL_ACTIVITY_RECHECK_MS)
    expect(retry).not.toHaveBeenCalled()

    working = false
    await vi.advanceTimersByTimeAsync(AUTOMATIC_INSTALL_ACTIVITY_RECHECK_MS)
    expect(retry).toHaveBeenCalledOnce()
    expect(installContext.isCurrent()).toBe(true)
    expect(await installContext.recordAttempt()).toBe(true)
    expect(await controller.recordAttempt('2.0.0', true)).toBe(false)
    expect((await new TeamUpdateRestartRecordStore(original.file).read())?.installAttempts).toBe(1)

    working = true
    await installContext.deferForActivity(retry)
    scope = otherProfile
    await vi.advanceTimersByTimeAsync(AUTOMATIC_INSTALL_ACTIVITY_RECHECK_MS)
    expect(retry).toHaveBeenCalledOnce()
  } finally {
    controller.cancel()
    vi.useRealTimers()
    await rm(directory, { recursive: true, force: true })
  }
})
