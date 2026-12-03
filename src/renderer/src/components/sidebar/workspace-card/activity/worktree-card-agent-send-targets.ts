import type { Translate } from '@/i18n/use-translate'
import { deriveRunningAgentSendTargets } from '@/lib/agent-session/messaging/running-agent-targets'
import { agentSendDisabledReasonLabel } from '@/lib/agent-session/messaging/agent-send-disabled-reason-label'
import type { SendTarget } from './worktree-agent-branch-context'
import type {
  selectSendTargetControlInputs,
  selectSendTargetInputs
} from './worktree-card-send-target-inputs'

export function buildWorktreeAgentSendTargetMap(
  control: ReturnType<typeof selectSendTargetControlInputs>,
  inputs: ReturnType<typeof selectSendTargetInputs>,
  worktreeId: string,
  t: Translate
): Map<string, SendTarget> | null {
  if (!control.targetMode) {
    return null
  }
  return new Map(
    deriveRunningAgentSendTargets(inputs, worktreeId).map((target) => [
      target.paneKey,
      control.targetMode?.status === 'sending' &&
      control.targetMode.sendingPaneKey === target.paneKey
        ? {
            status: 'sending' as const,
            disabledReason: t(
              'auto.components.sidebar.WorktreeCardAgents.sendingTarget',
              'Sending...'
            )
          }
        : {
            status: target.status,
            ...(target.disabledReason
              ? { disabledReason: agentSendDisabledReasonLabel(target.disabledReason) }
              : {})
          }
    ])
  )
}
