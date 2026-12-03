import { useState } from 'react'
import { ExternalLink, Plus, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import type {
  CcSwitchNativeAccount,
  CcSwitchProvider
} from '../../../../../../../shared/cc-switch/cc-switch-types'
import type { NativeChatCcSwitchControl } from './use-native-chat-cc-switch'
import { NativeChatModelSourceList } from './NativeChatModelSourceList'
import type { NativeChatModelBrand } from './native-chat-model-brand'
import type { ModelRouteClientApp } from './use-antigravity-provider-sources'

export type NativeChatSourceBrowse = {
  app: ModelRouteClientApp
  providerId?: string
  brand?: NativeChatModelBrand
}
type ClientGroup = {
  app: ModelRouteClientApp
  providers: readonly CcSwitchProvider[]
  nativeAccount?: CcSwitchNativeAccount
  showNative: boolean
}

export function NativeChatModelSources(props: {
  control: NativeChatCcSwitchControl
  alternate: { providers: readonly CcSwitchProvider[]; error: string | null }
  antigravity?: {
    providers: readonly CcSwitchProvider[]
    nativeAccount?: CcSwitchNativeAccount
    activeProviderId?: string
    error: string | null
  }
  currentApp: ModelRouteClientApp
  selectedBrowse?: NativeChatSourceBrowse | null
  reason?: string | null
  onBrowse: (target: NativeChatSourceBrowse) => Promise<void>
  onRefresh: () => void
  onManageAccount?: (app: ModelRouteClientApp) => void
  brand?: NativeChatModelBrand
}) {
  const t = useTranslate()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const antigravityGroup: ClientGroup = {
    app: 'antigravity',
    providers: props.antigravity?.providers ?? [],
    nativeAccount: props.antigravity?.nativeAccount,
    showNative: (props.antigravity?.providers.length ?? 0) === 0
  }
  const clients: ClientGroup[] =
    props.currentApp === 'antigravity'
      ? [
          antigravityGroup,
          { app: 'codex', providers: props.control.providers, showNative: true },
          { app: 'claude', providers: props.alternate.providers, showNative: true }
        ]
      : [
          {
            app: props.currentApp,
            providers: props.control.providers,
            nativeAccount: props.control.selection?.nativeAccount,
            showNative: true
          },
          {
            app: props.currentApp === 'codex' ? 'claude' : 'codex',
            providers: props.alternate.providers,
            showNative: true
          },
          antigravityGroup
        ]
  const sourceError = [props.control.error, props.alternate.error].filter(Boolean).join('\n')
  const group = (client: ClientGroup) => {
    const { app, providers, nativeAccount, showNative } = client
    const current = app === props.currentApp
    const currentId = current
      ? app === 'antigravity'
        ? props.antigravity?.activeProviderId
        : props.control.selection?.route?.providerId
      : null
    const selectedId = props.selectedBrowse
      ? props.selectedBrowse.app === app
        ? props.selectedBrowse.providerId
        : null
      : currentId
    const heading =
      app === 'claude'
        ? t('modelRoute.claudeClient', 'Claude Code')
        : app === 'antigravity'
          ? t('modelRoute.antigravityClient', 'Gemini · Antigravity')
          : t('modelRoute.codexClient', 'Codex')
    return (
      <div key={app} data-source-client={app}>
        <NativeChatModelSourceList
          app={app}
          heading={heading}
          providers={providers}
          showNative={showNative}
          nativeAccount={nativeAccount}
          onManageAccount={props.onManageAccount ? () => props.onManageAccount?.(app) : undefined}
          currentId={currentId}
          selectedId={selectedId}
          disabled={saving || props.control.busy}
          blockUnavailable
          onChoose={(provider) => {
            setSaving(true)
            setError(null)
            void props
              .onBrowse({
                app,
                providerId: provider?.id,
                brand: app === 'antigravity' ? 'google' : props.brand
              })
              .catch((cause: unknown) =>
                setError(cause instanceof Error ? cause.message : String(cause))
              )
              .finally(() => setSaving(false))
          }}
        />
      </div>
    )
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-3.5 py-2.5">
        <span className="text-sm font-semibold text-foreground">
          {t('modelRoute.selectProvider', 'Select Provider')}
        </span>
        <div className="flex items-center gap-1">
          {props.onManageAccount ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => props.onManageAccount?.(props.currentApp)}
            >
              <span>{t('modelRoute.manageProviders', 'Manage providers')}</span>
              <ExternalLink aria-hidden className="size-3" />
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={t('modelRoute.refreshSources', 'Refresh model sources')}
            className="text-muted-foreground hover:text-foreground"
            onClick={props.onRefresh}
          >
            <RefreshCw aria-hidden className="size-3" />
          </Button>
        </div>
      </div>
      {!props.control.selection?.canChange && props.reason && (
        <div
          role="status"
          data-source-locked-notice=""
          className="shrink-0 border-b border-border/60 bg-muted/55 px-3.5 py-2 text-xs text-muted-foreground"
        >
          {props.reason}
        </div>
      )}
      <div className="flex max-h-[min(24rem,55vh)] min-h-0 flex-1 overflow-hidden">
        <div
          key={props.currentApp}
          role="group"
          aria-label={t('modelRoute.sources', 'API providers and subscriptions')}
          className="min-w-0 flex-1 space-y-2 overflow-y-auto p-2 scrollbar-sleek"
        >
          <div
            role="group"
            aria-label={t('modelRoute.clients', 'AI clients')}
            className="space-y-2.5"
          >
            {clients.map((client) => group(client))}
          </div>
          {sourceError && (
            <p className="px-2 text-xs text-destructive" role="alert">
              {t('modelRoute.sourceError', 'Model sources: {{error}}', { error: sourceError })}
            </p>
          )}
          {error && (
            <p className="px-2 text-xs text-destructive" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
      {props.onManageAccount ? (
        <div className="shrink-0 border-t border-border/60 p-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-9 w-full justify-center gap-1.5 rounded-lg border border-dashed border-border/70 text-xs font-medium text-muted-foreground hover:border-border hover:bg-accent/60 hover:text-foreground"
            onClick={() => props.onManageAccount?.(props.currentApp)}
          >
            <Plus aria-hidden className="size-3.5" />
            <span>{t('modelRoute.addProviderOrAccount', 'Add provider or sign in')}</span>
          </Button>
        </div>
      ) : null}
    </div>
  )
}
