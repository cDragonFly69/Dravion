import { AgentIcon } from '@/components/agent/icons/AgentIcon'
import { MiniMaxIcon, OpenCodeGoIcon } from '@/components/status-bar/accounts/provider-icons'
import type { AccountProviderId } from './account-provider-preferences'

export function AccountProviderIcon({ id }: { id: AccountProviderId }): React.JSX.Element {
  if (id === 'minimax') {
    return <MiniMaxIcon size={20} />
  }
  if (id === 'opencode-go') {
    return <OpenCodeGoIcon size={20} />
  }
  return <AgentIcon agent={id} size={20} />
}
