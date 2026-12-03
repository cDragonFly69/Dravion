import type { StructuredAgentSessionCommandRefusalCause } from '../../../../../../shared/agent-session/view/structured-agent-session-composer'
import type { NativeChatComposerNoticeContent } from './native-chat-composer-notice'

export type NativeChatComposerErrorDetail = Pick<NativeChatComposerNoticeContent, 'action'> & {
  /** Error text Tavro did not write, shown apart and copyable. */
  errorText?: string
  /** A refused command's cause: its line is said only while that still holds. */
  refusedWhile?: StructuredAgentSessionCommandRefusalCause
}
