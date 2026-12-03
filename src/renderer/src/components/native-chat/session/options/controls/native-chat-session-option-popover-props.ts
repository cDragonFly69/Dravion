import type {
  SessionOptionsCliUpdate,
  SessionOptionDescriptor,
  SessionOptionValue
} from '../../../../../../../shared/native-chat/input/native-chat-session-options'
import type { NativeChatCcSwitchControl } from './use-native-chat-cc-switch'
import type { NativeChatOptionPickerRequest } from './native-chat-option-picker-request'

export type NativeChatSessionOptionPopoverProps = {
  agent?: string
  cliUpdate?: SessionOptionsCliUpdate
  ccSwitch: NativeChatCcSwitchControl
  onPickModel: (value: string) => Promise<unknown>
  onDemandModels?: (relist: boolean) => void
  model: SessionOptionDescriptor
  options: readonly SessionOptionDescriptor[]
  isWorking: boolean
  pendingIds: ReadonlySet<string>
  request: NativeChatOptionPickerRequest | null
  onSet: (descriptor: SessionOptionDescriptor, value: SessionOptionValue) => void
  onAction: (descriptor: SessionOptionDescriptor) => void
  focusComposer?: () => void
}
