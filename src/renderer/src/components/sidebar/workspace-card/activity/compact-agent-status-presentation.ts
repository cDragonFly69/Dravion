import type { AgentDotState } from '@/components/agent/status/AgentStateDot'

export type CompactAgentStatusKind =
  | 'working'
  | 'monitoring'
  | 'permission'
  | 'input'
  | 'failed'
  | 'unconfirmed'
  | 'done'
  | 'interrupted'
  | 'idle'

export type CompactAgentStatusPresentation = {
  readonly kind: CompactAgentStatusKind
  /** Blue dot marks unread sessions except when approval/input or live execution takes precedence. */
  readonly showUnreadDot: boolean
  /** Bold title marks unread sessions unless awaiting approval takes precedence. */
  readonly boldTitle: boolean
  /** Completed check stays vivid while unread and softens after the user reads it. */
  readonly mutedOutcome: boolean
  /** Active execution spins; approval/input pulses gently; settled states stay still. */
  readonly motion: 'none' | 'spin' | 'breathe'
}

export function resolveCompactAgentStatusPresentation(
  state: AgentDotState,
  options: { readonly unread?: boolean; readonly reviewReady?: boolean } = {}
): CompactAgentStatusPresentation {
  const { unread = false } = options
  if (state === 'working') {
    return {
      kind: 'working',
      showUnreadDot: false,
      boldTitle: false,
      mutedOutcome: false,
      motion: 'spin'
    }
  }
  if (state === 'monitoring') {
    return {
      kind: 'monitoring',
      showUnreadDot: false,
      boldTitle: false,
      mutedOutcome: false,
      motion: 'spin'
    }
  }
  if (state === 'permission') {
    return {
      kind: 'permission',
      showUnreadDot: false,
      boldTitle: true,
      mutedOutcome: false,
      motion: 'breathe'
    }
  }
  if (state === 'waiting' || state === 'blocked') {
    return {
      kind: 'input',
      showUnreadDot: false,
      boldTitle: true,
      mutedOutcome: false,
      motion: 'breathe'
    }
  }
  if (state === 'failed') {
    return {
      kind: 'failed',
      showUnreadDot: unread,
      boldTitle: unread,
      mutedOutcome: false,
      motion: 'none'
    }
  }
  if (state === 'unconfirmed' || state === 'unverifiable') {
    return {
      kind: 'unconfirmed',
      showUnreadDot: false,
      boldTitle: unread,
      mutedOutcome: false,
      motion: 'breathe'
    }
  }
  if (state === 'done') {
    return {
      kind: 'done',
      showUnreadDot: unread,
      boldTitle: unread,
      mutedOutcome: !unread,
      motion: 'none'
    }
  }
  if (state === 'interrupted') {
    return {
      kind: 'interrupted',
      showUnreadDot: unread,
      boldTitle: unread,
      mutedOutcome: true,
      motion: 'none'
    }
  }
  return {
    kind: 'idle',
    showUnreadDot: unread,
    boldTitle: unread,
    mutedOutcome: true,
    motion: 'none'
  }
}

const ROLLED_UP_PRIORITY: readonly CompactAgentStatusKind[] = [
  'permission',
  'input',
  'failed',
  'unconfirmed',
  'working',
  'monitoring',
  'done',
  'interrupted',
  'idle'
]

export type CompactAgentStatusSample = {
  readonly state: AgentDotState
  readonly unread?: boolean
  readonly reviewReady?: boolean
}

export function selectRolledUpCompactAgentStatus(
  samples: readonly CompactAgentStatusSample[]
): CompactAgentStatusSample {
  let best: CompactAgentStatusSample = { state: 'idle', unread: false, reviewReady: false }
  let bestRank = ROLLED_UP_PRIORITY.length
  let anyUnread = false
  for (const sample of samples) {
    if (sample.unread) {
      anyUnread = true
    }
    const { kind } = resolveCompactAgentStatusPresentation(sample.state, sample)
    const rank = ROLLED_UP_PRIORITY.indexOf(kind)
    if (rank !== -1 && rank < bestRank) {
      best = sample
      bestRank = rank
    }
  }
  return { ...best, unread: anyUnread }
}
