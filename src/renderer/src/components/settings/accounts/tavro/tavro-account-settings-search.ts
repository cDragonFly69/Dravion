import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { translate } from '@/i18n/i18n'
import { translateSearchKeyword } from '../../search/settings-search-keywords'

export const getTavroAccountSettingsSearchEntries = createLocalizedCatalog(() => [
  {
    title: translate('auto.components.settings.tavroAccount.account', 'Tavro account'),
    description: translate(
      'auto.components.settings.tavroAccount.searchDescription',
      'Sign in or out of the account used by Artifacts and Tavro Relay.'
    ),
    keywords: [
      ...translateSearchKeyword('auto.components.settings.tavroAccount.keywordAccount', 'account'),
      ...translateSearchKeyword('auto.components.settings.tavroAccount.keywordLogin', 'login'),
      ...translateSearchKeyword('auto.components.settings.tavroAccount.keywordLogout', 'logout'),
      ...translateSearchKeyword('auto.components.settings.tavroAccount.keywordSignIn', 'sign in'),
      ...translateSearchKeyword('auto.components.settings.tavroAccount.keywordSignOut', 'sign out'),
      ...translateSearchKeyword('auto.components.settings.tavroAccount.keywordRelay', 'relay'),
      ...translateSearchKeyword('auto.components.settings.tavroAccount.keywordCloud', 'cloud')
    ]
  }
])
