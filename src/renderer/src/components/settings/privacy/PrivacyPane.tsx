import { ShieldCheck } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { SettingsGroup } from '../section-layout/SettingsGroup'
import { PrivacyDiagnosticsSection } from './PrivacyDiagnosticsSection'
import { PRIVACY_SETTING_ANCHORS } from './privacy-search'

export function PrivacyPane(): React.JSX.Element {
  const t = useTranslate()
  return (
    <SettingsGroup id={PRIVACY_SETTING_ANCHORS.overview}>
      <div data-settings-row="" className="flex items-start gap-2 py-2">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" />
        <div className="space-y-1">
          <p className="text-sm">{t('dravion.product.privacyTitle', 'Local diagnostics only')}</p>
          <p className="text-xs text-muted-foreground">
            {t(
              'dravion.product.privacyDescription',
              'Tavro does not send usage data or diagnostic reports to Tavro. Diagnostic files stay on this computer.'
            )}
          </p>
        </div>
      </div>
      <PrivacyDiagnosticsSection />
    </SettingsGroup>
  )
}
