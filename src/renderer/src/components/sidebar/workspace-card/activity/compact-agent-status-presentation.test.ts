import { describe, expect, it } from 'vitest'
import {
  resolveCompactAgentStatusPresentation,
  selectRolledUpCompactAgentStatus
} from './compact-agent-status-presentation'

describe('compact-agent-status-presentation', () => {
  it('uses spinning motion without unread dot for working and monitoring states', () => {
    const working = resolveCompactAgentStatusPresentation('working', { unread: true })
    expect(working).toEqual({
      kind: 'working',
      showUnreadDot: false,
      boldTitle: false,
      mutedOutcome: false,
      motion: 'spin'
    })

    const monitoring = resolveCompactAgentStatusPresentation('monitoring')
    expect(monitoring.kind).toBe('monitoring')
    expect(monitoring.motion).toBe('spin')
    expect(monitoring.showUnreadDot).toBe(false)
  })

  it('prioritizes approval/input breathing attention over ordinary unread dots', () => {
    const permission = resolveCompactAgentStatusPresentation('permission', { unread: true })
    expect(permission.kind).toBe('permission')
    expect(permission.motion).toBe('breathe')
    expect(permission.showUnreadDot).toBe(false)
    expect(permission.boldTitle).toBe(true)

    const waiting = resolveCompactAgentStatusPresentation('waiting', { unread: true })
    const blocked = resolveCompactAgentStatusPresentation('blocked')
    expect(waiting.kind).toBe('input')
    expect(blocked.kind).toBe('input')
    expect(waiting.motion).toBe('breathe')
    expect(waiting.showUnreadDot).toBe(false)
  })

  it('separates execution outcome from unread state for done, failed, interrupted, and idle', () => {
    const doneUnread = resolveCompactAgentStatusPresentation('done', { unread: true })
    expect(doneUnread).toEqual({
      kind: 'done',
      showUnreadDot: true,
      boldTitle: true,
      mutedOutcome: false,
      motion: 'none'
    })

    const doneRead = resolveCompactAgentStatusPresentation('done', { unread: false })
    expect(doneRead).toEqual({
      kind: 'done',
      showUnreadDot: false,
      boldTitle: false,
      mutedOutcome: true,
      motion: 'none'
    })

    const failedRead = resolveCompactAgentStatusPresentation('failed', { unread: false })
    expect(failedRead).toEqual({
      kind: 'failed',
      showUnreadDot: false,
      boldTitle: false,
      mutedOutcome: false,
      motion: 'none'
    })

    const failedUnread = resolveCompactAgentStatusPresentation('failed', { unread: true })
    expect(failedUnread.showUnreadDot).toBe(true)
    expect(failedUnread.boldTitle).toBe(true)
    expect(failedUnread.mutedOutcome).toBe(false)

    expect(resolveCompactAgentStatusPresentation('interrupted').kind).toBe('interrupted')
    expect(resolveCompactAgentStatusPresentation('idle', { unread: true }).showUnreadDot).toBe(true)
  })

  it('rolls up the highest-priority execution status while preserving any sibling unread flag', () => {
    expect(
      selectRolledUpCompactAgentStatus([
        { state: 'idle' },
        { state: 'done', unread: true },
        { state: 'working' }
      ])
    ).toEqual({ state: 'working', unread: true })

    expect(
      selectRolledUpCompactAgentStatus([
        { state: 'working' },
        { state: 'failed' },
        { state: 'waiting' },
        { state: 'permission' }
      ]).state
    ).toBe('permission')

    expect(
      selectRolledUpCompactAgentStatus([{ state: 'idle' }, { state: 'done', unread: true }])
    ).toEqual({ state: 'done', unread: true })
  })
})
