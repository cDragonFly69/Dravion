import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet'
import { useTranslate } from '@/i18n/use-translate'
import { useStructuredAgentSessionHostPlace } from '@/components/native-chat/pane/ownership/use-structured-agent-session-host-label'
import type { AgentEnvironmentAgent } from '../../../../shared/agent-environment/agent-environment-types'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import { AgentEnvironmentPanel } from './AgentEnvironmentPanel'
import { useAgentEnvironment } from './use-agent-environment'
import { environmentAgentLabel } from './agent-environment-target'

export function AgentEnvironmentSheet({
  agent,
  target,
  onClose
}: {
  agent: AgentEnvironmentAgent
  target: RuntimeClientTarget
  onClose: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const hostName = useStructuredAgentSessionHostPlace(target)
  const environment = useAgentEnvironment(target, agent)
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
    >
      <SheetContent className="w-full sm:max-w-2xl">
        <SheetHeader>
          <div className="pr-8">
            <SheetTitle>
              {t('agentEnvironment.title', '{{agent}} environment check', {
                agent: environmentAgentLabel(agent)
              })}
            </SheetTitle>
          </div>
          <SheetDescription>
            {t('agentEnvironment.host', 'Host: {{host}}', { host: hostName })}
          </SheetDescription>
        </SheetHeader>
        <div className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto p-4 pt-0">
          <AgentEnvironmentPanel
            agent={agent}
            hostName={hostName}
            status={environment.status}
            pending={environment.pending}
            error={environment.error}
            onCheck={environment.check}
            onReload={environment.reload}
            onApply={environment.apply}
            onRestore={environment.restore}
          />
        </div>
      </SheetContent>
    </Sheet>
  )
}
