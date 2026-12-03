import type { CcSwitchRoute, CcSwitchRouteBinding } from '../../shared/cc-switch/cc-switch-types'
import { resolveCcSwitchCliProvider, type ResolvedCcSwitchCliProvider } from './cc-switch-provider'

export function resolveCcSwitchCliRoute(
  route: CcSwitchRoute,
  dbPath?: string
): ResolvedCcSwitchCliProvider {
  return resolveCcSwitchCliProvider(route, dbPath)
}

export function bindCcSwitchCliRoute(route: CcSwitchRoute, dbPath?: string): CcSwitchRouteBinding {
  const provider = resolveCcSwitchCliRoute(route, dbPath)
  return {
    route: { ...route },
    endpointIdentity: provider.endpointIdentity,
    ...(provider.authentication === 'official' ? { source: 'official' } : {})
  }
}

export function resolveBoundCcSwitchCliRoute(
  binding: CcSwitchRouteBinding
): ResolvedCcSwitchCliProvider {
  const provider = resolveCcSwitchCliRoute(binding.route)
  if (
    provider.endpointIdentity !== binding.endpointIdentity ||
    (provider.authentication === 'official') !== (binding.source === 'official')
  ) {
    throw new Error(
      'The selected CC Switch API address or protocol changed. Select the provider again.'
    )
  }
  return provider
}
