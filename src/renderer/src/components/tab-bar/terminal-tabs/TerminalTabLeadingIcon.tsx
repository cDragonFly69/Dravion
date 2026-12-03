import { AgentStateDot } from '@/components/agent/status/AgentStateDot'
import { AgentIcon } from '@/components/agent/icons/AgentIcon'
import { cn } from '@/lib/class-names'
import type { TerminalTab } from '../../../../../shared/workspace-layout/terminal-tab-types'
import type { TerminalAgent } from '../../../../../shared/agent-status/identity/terminal-agent'
import '../../sidebar/workspace-card/activity/worktree-card-empty-inputs'
import { ShellIcon } from '../../terminal/shells/ShellIcon'
import {
  terminalTabActivityToAgentDotState,
  type TerminalTabActivityStatus
} from './terminal-tab-activity-status'
import { useTranslate } from '@/i18n/use-translate'

type TerminalTabLeadingIconProps = {
  agent: TerminalAgent | null
  shell: TerminalTab['shellOverride']
  isActive: boolean
  /** Shown in place of the agent's icon: a bot's tabs show the bot's picture. */
  identity?: React.ReactNode
}

type TerminalTabAgentIdentityIconProps = {
  agent: TerminalAgent
  isActive: boolean
  className?: string
}

function TerminalTabAgentIdentityIcon({
  agent,
  isActive,
  className
}: TerminalTabAgentIdentityIconProps): React.JSX.Element {
  return (
    <span
      className={cn('inline-flex', !isActive && 'opacity-70', className)}
      data-agent-icon={agent}
      aria-hidden
    >
      <AgentIcon agent={agent} size={15} />
    </span>
  )
}

export function TerminalTabLeadingIcon({
  agent,
  shell,
  isActive,
  identity
}: TerminalTabLeadingIconProps): React.JSX.Element {
  if (identity) {
    return (
      <span className={cn('mr-1.5 inline-flex shrink-0', !isActive && 'opacity-70')} aria-hidden>
        {identity}
      </span>
    )
  }

  if (agent) {
    return (
      <TerminalTabAgentIdentityIcon agent={agent} isActive={isActive} className="mr-1.5 shrink-0" />
    )
  }

  return (
    <span
      className={cn('mr-1.5 inline-flex shrink-0', !isActive && 'opacity-70')}
      data-shell-icon={shell ?? 'generic'}
      aria-hidden
    >
      <ShellIcon shell={shell} size={15} />
    </span>
  )
}

export function TerminalTabTrailingStatus({
  activityStatus,
  showUnreadActivity,
  progress
}: {
  activityStatus: TerminalTabActivityStatus
  showUnreadActivity: boolean
  progress?: number
}): React.JSX.Element | null {
  const t = useTranslate()
  const dotState = terminalTabActivityToAgentDotState(activityStatus)
  if (dotState) {
    return (
      <span
        data-testid="tab-agent-activity-indicator"
        data-agent-activity-status={activityStatus}
        className="mr-1 inline-flex shrink-0 items-center justify-center"
      >
        <AgentStateDot state={dotState} size="sm" title={null} progress={progress} />
      </span>
    )
  }

  if (showUnreadActivity) {
    return (
      <span
        data-testid="tab-activity-bell"
        aria-label={t(
          'auto.components.tab.bar.TerminalTabLeadingIcon.7ab2964bea',
          'Unread agent completion'
        )}
        className="mr-1 inline-flex shrink-0 items-center justify-center"
      >
        <span className="size-1.5 rounded-full bg-blue-500" aria-hidden />
      </span>
    )
  }

  return null
}
