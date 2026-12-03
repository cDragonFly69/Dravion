import { useEffect, useMemo, useState } from 'react'
import { useCcSwitchProviders } from '@/hooks/use-cc-switch-providers'
import { useOfficialModelCatalog } from '@/hooks/use-cc-switch-model-catalog'
import type {
  CcSwitchApp,
  CcSwitchProvider,
  CcSwitchRoute
} from '../../../../../../../shared/cc-switch/cc-switch-types'
import type { NativeChatCcSwitchControl } from './use-native-chat-cc-switch'
import type { NativeChatSourceBrowse } from './NativeChatModelSources'
import {
  clientModelBrand,
  nativeChatModelBrand,
  type NativeChatModelBrand
} from './native-chat-model-brand'
import {
  antigravityAccountIdFromProviderId,
  useAntigravityProviderSources,
  type ModelRouteClientApp
} from './use-antigravity-provider-sources'

function collectConfiguredBrands(input: {
  currentApp?: ModelRouteClientApp
  currentModel?: string
  providers: readonly CcSwitchProvider[]
  alternateApp: CcSwitchApp
  alternateProviders: readonly CcSwitchProvider[]
  antigravityProviders: readonly CcSwitchProvider[]
}): Set<NativeChatModelBrand> {
  const brands = new Set<NativeChatModelBrand>()
  if (input.currentApp) {
    brands.add(clientModelBrand(input.currentApp))
  }
  if (input.currentModel) {
    const modelBrand = nativeChatModelBrand(input.currentModel)
    if (modelBrand !== 'other') {
      brands.add(modelBrand)
    }
  }
  if (input.alternateProviders.length > 0) {
    brands.add(clientModelBrand(input.alternateApp))
  }
  if (input.antigravityProviders.length > 0) {
    brands.add('google')
  }
  for (const provider of [...input.providers, ...input.alternateProviders]) {
    const nameBrand = nativeChatModelBrand(provider.name)
    if (nameBrand !== 'other') {
      brands.add(nameBrand)
    }
    for (const model of provider.models) {
      const modelBrand = nativeChatModelBrand(model.id, model.label)
      if (modelBrand !== 'other') {
        brands.add(modelBrand)
      }
    }
  }
  return brands
}

export function useNativeChatModelBrowser(
  control: NativeChatCcSwitchControl,
  open: boolean,
  currentModel?: string
) {
  const [browse, setBrowse] = useState<NativeChatSourceBrowse | null>(null)
  const currentClient = control.currentClientApp ?? control.app
  const selectedClient = browse?.app ?? currentClient
  const browsingCurrent = selectedClient === currentClient
  const alternateApp: CcSwitchApp = control.app === 'claude' ? 'codex' : 'claude'
  const alternateCatalog = useCcSwitchProviders(
    (control.available || currentClient === 'antigravity') && open ? alternateApp : undefined
  )
  const antigravityCatalog = useAntigravityProviderSources(open)
  const availableBrands = useMemo(
    () =>
      collectConfiguredBrands({
        currentApp: currentClient,
        currentModel,
        providers: control.providers,
        alternateApp,
        alternateProviders: alternateCatalog.providers,
        antigravityProviders: antigravityCatalog.providers
      }),
    [
      currentClient,
      currentModel,
      control.providers,
      alternateApp,
      alternateCatalog.providers,
      antigravityCatalog.providers
    ]
  )
  const currentBrand = nativeChatModelBrand(currentModel)
  const catalogApp: CcSwitchApp | undefined =
    selectedClient === 'antigravity' ? undefined : selectedClient
  const catalog = useOfficialModelCatalog(
    control.available ? catalogApp : undefined,
    browse?.brand ??
      (currentBrand === 'other' && selectedClient ? clientModelBrand(selectedClient) : currentBrand)
  )
  const { reload } = catalog
  useEffect(() => {
    if (open) {
      reload()
    }
  }, [open, reload])
  const browseBrand = (brand: NativeChatModelBrand) => {
    if (brand === 'google' && antigravityCatalog.providers.length > 0) {
      setBrowse({
        app: 'antigravity',
        providerId:
          browse?.app === 'antigravity' ? browse.providerId : antigravityCatalog.activeProviderId,
        brand: 'google'
      })
      return
    }
    if (selectedClient) {
      const targetApp: ModelRouteClientApp =
        selectedClient === 'antigravity' && brand !== 'google'
          ? (control.app ?? 'codex')
          : selectedClient
      setBrowse({
        app: targetApp,
        providerId:
          browse && browse.app === targetApp
            ? browse.providerId
            : targetApp === control.app
              ? control.selection?.route?.providerId
              : undefined,
        brand
      })
    }
  }
  const selectSource = async (
    target: NativeChatSourceBrowse,
    routeFor: (model: string, provider: CcSwitchProvider, app: CcSwitchApp) => CcSwitchRoute
  ) => {
    if (target.app === 'antigravity') {
      if (currentClient === 'antigravity') {
        await antigravityCatalog.selectAccount(target.providerId)
        setBrowse(null)
        return true
      }
      setBrowse({ ...target, brand: 'google' })
      return false
    }
    if (target.app === control.app && currentModel && control.selection?.canChange) {
      const provider = control.providers.find((entry) => entry.id === target.providerId)
      await control.select(
        provider ? routeFor(currentModel, provider, target.app) : null,
        provider ? undefined : currentModel
      )
      setBrowse(null)
      return true
    }
    setBrowse(target)
    return false
  }
  const startSelectedChat = async (
    value: string,
    supplier: CcSwitchProvider | undefined,
    routeFor: (model: string, provider: CcSwitchProvider, app: CcSwitchApp) => CcSwitchRoute
  ) => {
    if (!selectedClient) {
      return
    }
    const isAgy = selectedClient === 'antigravity'
    const agyId = isAgy
      ? antigravityAccountIdFromProviderId(
          supplier?.id ?? browse?.providerId ?? antigravityCatalog.activeProviderId
        )
      : undefined
    await control.startChat(
      selectedClient,
      supplier && !isAgy ? routeFor(value, supplier, selectedClient) : null,
      value,
      agyId
    )
  }
  const providers =
    selectedClient === 'antigravity'
      ? antigravityCatalog.providers
      : selectedClient === control.app
        ? control.providers
        : alternateCatalog.providers
  return {
    browse,
    setBrowse,
    selectedClient,
    browsingCurrent,
    alternateCatalog,
    antigravityCatalog,
    catalog,
    providers,
    availableBrands,
    browseBrand,
    selectSource,
    startSelectedChat
  }
}
