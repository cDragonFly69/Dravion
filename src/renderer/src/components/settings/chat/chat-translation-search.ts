import { translate } from '@/i18n/i18n'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import type { SettingsSearchEntry } from '../search/settings-search'

export const getChatTranslationSearchEntry = createLocalizedCatalog((): SettingsSearchEntry => ({
  title: translate('chatTranslation.title', 'Chat translation'),
  targetSectionId: 'chat-translation',
  keywords: [translate('chatTranslation.searchTerms', 'translation API CC Switch DeepSeek')]
}))
