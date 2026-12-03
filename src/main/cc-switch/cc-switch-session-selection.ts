import type {
  CcSwitchRouteBinding,
  CcSwitchSelection
} from '../../shared/cc-switch/cc-switch-types'
import type { StructuredAgentSessionHost } from '../native-chat/agent-session-wire/host/structured-agent-session-host'
import { sameCcSwitchRouteSource, sessionCcSwitchSelection } from './cc-switch-session-policy'

export async function changeCcSwitchSessionRoute(
  host: StructuredAgentSessionHost,
  sessionId: string,
  binding: CcSwitchRouteBinding | null,
  nativeModel?: string,
  modelPicked?: true
): Promise<CcSwitchSelection> {
  await host.conversation(sessionId)
  const changes = host.launchChanges()
  return changes.change(
    sessionId,
    async (assertCurrent, live) => {
      const { store } = host.deps
      const next = await store.updateRecord(
        sessionId,
        { kind: 'cc-switch-route', binding, nativeModel, modelPicked, now: Date.now() },
        assertCurrent
      )
      return sessionCcSwitchSelection(next, live ? !(await changes.canChange(sessionId)) : false)
    },
    { allowLive: (record) => sameCcSwitchRouteSource(record.ccSwitch, binding) }
  )
}
