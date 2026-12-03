import { isPluginInstallLinkArgument } from '../../../shared/plugins/catalog/plugin-install-link'
import { parseSkillShareId } from '../../../shared/skills/sharing/skill-share-link'

/** Claim only Tavro routes and legacy Tavro links, leaving unrelated schemes to the system. */
export function isRoutedTavroDeepLink(url: string): boolean {
  return parseSkillShareId(url) !== null || isPluginInstallLinkArgument(url)
}
