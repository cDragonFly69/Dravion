import {
  parseTavroSessionAddress,
  type TavroSessionId
} from '../../../../../shared/agent-session/identity/tavro-session-address'
import { structuredWorkerTavroSessionIdForIncarnation } from '../../terminal-authority/structured-sessions/structured-worker-identity'
import { canonicalTavroSessionId } from './canonical-tavro-session-id'

/** Resolve structured incarnations or chat addresses to bare session ids; PTYs have none. */
export function dispatchAssigneeTavroSessionId(assignee: {
  handle: string
  processIncarnation: string | null | undefined
}): TavroSessionId | null {
  const tavroSessionId =
    structuredWorkerTavroSessionIdForIncarnation(assignee.processIncarnation) ??
    parseTavroSessionAddress(assignee.handle)
  return tavroSessionId === null ? null : canonicalTavroSessionId(tavroSessionId)
}
