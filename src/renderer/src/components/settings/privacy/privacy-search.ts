import { translate } from '@/i18n/i18n'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'

export const PRIVACY_SETTING_ANCHORS = {
  overview: 'privacy-overview',
  diagnostics: 'privacy-diagnostics'
} as const

export const getPrivacyPaneSearchEntries = createLocalizedCatalog(() => [
  {
    targetSectionId: PRIVACY_SETTING_ANCHORS.overview,
    title: translate('dravion.product.privacyPage', 'Privacy & local diagnostics'),
    description: translate(
      'dravion.product.privacyDescription',
      'Tavro does not send usage data or diagnostic reports to Tavro. Diagnostic files stay on this computer.'
    )
  },
  {
    targetSectionId: PRIVACY_SETTING_ANCHORS.diagnostics,
    title: translate('dravion.product.diagnosticsTitle', 'Local diagnostic file'),
    description: translate(
      'dravion.product.diagnosticsDescription',
      'Create a redacted copy of recent app activity and errors for local review. No upload is available.'
    )
  }
])
