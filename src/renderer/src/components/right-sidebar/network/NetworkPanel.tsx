import {
  ManagedNetworkConnections,
  type GetNetworkConnections
} from '@/components/settings/advanced/network/ManagedNetworkConnections'
import type { NetworkConnectionDraft } from '@/components/settings/advanced/network/NetworkConnectionRow'
import { useTranslate } from '@/i18n/use-translate'
import { useNetworkConnectionDraft } from './use-network-connection-draft'

export default function NetworkPanel(): React.JSX.Element {
  const api = window.api.settings.managedNetwork
  const onAskAI = useNetworkConnectionDraft()
  return <NetworkPanelContent getConnections={api?.connections} onAskAI={onAskAI} />
}

export function NetworkPanelContent({
  getConnections,
  onAskAI
}: {
  getConnections?: GetNetworkConnections
  onAskAI?: NetworkConnectionDraft
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col" aria-labelledby="network-panel-title">
      <header className="flex h-9 shrink-0 items-center border-b border-border px-3">
        <h2 id="network-panel-title" className="text-xs font-medium">
          {t('settings.managedNetwork.panelTitle', 'Network')}
        </h2>
      </header>
      {getConnections ? (
        <ManagedNetworkConnections
          getConnections={getConnections}
          appearance="sidebar"
          onAskAI={onAskAI}
        />
      ) : (
        <p className="px-3 py-2 text-xs text-muted-foreground">
          {t(
            'settings.managedNetwork.desktopOnly',
            'Managed network controls are available in the desktop app.'
          )}
        </p>
      )}
    </section>
  )
}
