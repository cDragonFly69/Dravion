import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'
import type { CcSwitchSelection } from '../../../../../../../shared/cc-switch/cc-switch-types'
import type { ModelRouteClientApp } from './use-antigravity-provider-sources'

export function useNativeChatModelSourceControls(
  control: { available: boolean; selection: CcSwitchSelection | null },
  client: ModelRouteClientApp | undefined,
  setOpen: (open: boolean) => void
) {
  const t = useTranslate()
  const { selection } = control
  const openSettingsTarget = useAppStore((state) => state.openSettingsTarget)
  const openSettingsPage = useAppStore((state) => state.openSettingsPage)
  return {
    routeReason:
      selection?.reasonCode === 'busy'
        ? t(
            'modelRoute.busySource',
            'Finish or stop the current work and queued messages before changing the API provider.'
          )
        : (selection?.reason ?? null),
    manageAccount:
      control.available && client
        ? (accountClient: ModelRouteClientApp = client) => {
            setOpen(false)
            openSettingsTarget({
              pane: 'accounts',
              repoId: null,
              sectionId: `accounts-${accountClient}`,
              hostScope: { kind: 'local' },
              intent: 'native-accounts'
            })
            openSettingsPage()
          }
        : undefined
  }
}
