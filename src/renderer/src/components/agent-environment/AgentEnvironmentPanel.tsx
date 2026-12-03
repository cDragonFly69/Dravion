import { CircleCheck, CircleHelp, RefreshCw, TriangleAlert } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SecuritySurface } from '@/components/ui/security-surface'
import { SettingsGroup } from '@/components/settings/section-layout/SettingsGroup'
import { useIntlLocale, useTranslate, type Translate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type {
  AgentEnvironmentAgent,
  AgentEnvironmentCheck,
  AgentEnvironmentStatus
} from '../../../../shared/agent-environment/agent-environment-types'
import type { EnvironmentOperation } from './use-agent-environment'
import { AgentEnvironmentSystemChanges } from './AgentEnvironmentSystemChanges'

function checkName(id: AgentEnvironmentCheck['id'], t: Translate): string {
  switch (id) {
    case 'egress':
      return t('agentEnvironment.check.egress', 'Network exit location')
    case 'location':
      return t('agentEnvironment.check.location', 'Location services')
    case 'timezone':
      return t('agentEnvironment.check.timezone', 'Time zone matches network location')
    case 'region':
      return t('agentEnvironment.check.region', 'Region matches network location')
    case 'language':
      return t('agentEnvironment.check.language', 'Language matches network location')
    case 'connectivity':
      return t('agentEnvironment.check.connectivity', 'Official API connectivity')
  }
}

function operationName(operation: EnvironmentOperation, host: string, t: Translate): string {
  switch (operation) {
    case 'loading':
      return t('agentEnvironment.loading', 'Reading saved results…')
    case 'checking':
      return t('agentEnvironment.checking', 'Checking environment…')
    case 'applying':
      return t(
        'agentEnvironment.applying',
        'Applying settings; confirm system authorization on {{host}} if prompted…',
        { host }
      )
    case 'restoring':
      return t(
        'agentEnvironment.restoring',
        'Restoring settings; confirm system authorization on {{host}} if prompted…',
        { host }
      )
  }
}

function checkDetail(detail: string, t: Translate): string {
  switch (detail) {
    case 'anonymousOnly':
      return t(
        'agentEnvironment.detail.anonymousOnly',
        'This anonymous request checks connectivity, not sign-in status or model access.'
      )
    case 'routeUnconfirmed':
      return t(
        'agentEnvironment.detail.routeUnconfirmed',
        'The check could not confirm that it uses the same network route as this agent. Review the route before changing system settings.'
      )
    case 'routeUnavailable':
      return t(
        'agentEnvironment.detail.routeUnavailable',
        'This agent’s network route is unavailable, so its network location could not be checked.'
      )
    default:
      return detail
  }
}

function CheckStatusIcon({
  status
}: {
  status: AgentEnvironmentCheck['status']
}): React.JSX.Element {
  const Icon = status === 'ok' ? CircleCheck : status === 'warning' ? TriangleAlert : CircleHelp
  return (
    <Icon
      aria-hidden
      className={cn(
        'size-4 shrink-0',
        status === 'ok'
          ? 'text-status-success'
          : status === 'warning'
            ? 'text-status-warning-text'
            : 'text-muted-foreground'
      )}
    />
  )
}

function CheckRow({ check }: { check: AgentEnvironmentCheck }): React.JSX.Element {
  const t = useTranslate()
  let actual = check.actual ?? t('agentEnvironment.unavailableValue', 'Unavailable')
  if (check.id === 'location') {
    if (check.actual === 'enabled') {
      actual = t('agentEnvironment.locationEnabled', 'Enabled')
    }
    if (check.actual === 'disabled') {
      actual = t('agentEnvironment.locationDisabled', 'Disabled')
    }
    if (check.actual === 'unavailable') {
      actual = t('agentEnvironment.unavailableValue', 'Unavailable')
    }
  }
  return (
    <div data-settings-row className="flex items-start gap-3 py-4">
      <div className="pt-0.5">
        <CheckStatusIcon status={check.status} />
      </div>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium">{checkName(check.id, t)}</p>
          <Badge
            variant={
              check.status === 'ok'
                ? 'success'
                : check.status === 'warning'
                  ? 'warning'
                  : 'secondary'
            }
          >
            {check.status === 'ok'
              ? check.id === 'connectivity'
                ? t('agentEnvironment.responded', 'Responded')
                : t('agentEnvironment.ok', 'Normal')
              : check.status === 'warning'
                ? t('agentEnvironment.review', 'Review')
                : t('agentEnvironment.unavailableValue', 'Unavailable')}
          </Badge>
        </div>
        <p className="font-mono text-xs text-muted-foreground wrap-anywhere">{actual}</p>
        {check.expected ? (
          <p className="text-xs text-muted-foreground wrap-anywhere">
            {t('agentEnvironment.expected', 'Expected: {{value}}', { value: check.expected })}
          </p>
        ) : null}
        {check.detail ? (
          <p className="text-xs text-muted-foreground wrap-anywhere">
            {checkDetail(check.detail, t)}
          </p>
        ) : null}
      </div>
    </div>
  )
}

export type AgentEnvironmentPanelProps = {
  agent: AgentEnvironmentAgent
  hostName: string
  status: AgentEnvironmentStatus
  pending: EnvironmentOperation | null
  error: string | null
  onCheck: () => void
  onReload: () => void
  onApply: () => void
  onRestore: () => void
}

export function AgentEnvironmentPanel({
  agent,
  hostName,
  status,
  pending,
  error,
  onCheck,
  onReload,
  onApply,
  onRestore
}: AgentEnvironmentPanelProps): React.JSX.Element {
  const t = useTranslate()
  const locale = useIntlLocale()
  const report = status.report
  const allOk = Boolean(
    report?.checks.length && report.checks.every((check) => check.status === 'ok')
  )
  const hasWarning = report?.checks.some((check) => check.status === 'warning')
  const summary = allOk
    ? t('agentEnvironment.summaryOk', 'All detected items are normal')
    : hasWarning
      ? t('agentEnvironment.summaryReview', 'Some settings need review')
      : t('agentEnvironment.summaryUnavailable', 'Environment status is incomplete')
  const route =
    report?.route.kind === 'proxy'
      ? t('agentEnvironment.routeProxy', 'Proxy: {{endpoint}}', {
          endpoint: report.route.endpoint ?? t('agentEnvironment.unavailableValue', 'Unavailable')
        })
      : report?.route.kind === 'direct'
        ? t('agentEnvironment.routeDirect', 'Network route: direct connection')
        : t('agentEnvironment.routeUnresolved', 'Network route could not be determined')
  const busy = pending !== null
  return (
    <SecuritySurface>
      <div className="@container space-y-5 text-foreground">
        <SettingsGroup>
          <div className="flex flex-wrap items-center gap-3 py-4">
            <CheckStatusIcon status={allOk ? 'ok' : hasWarning ? 'warning' : 'unavailable'} />
            <div className="min-w-0 flex-1 basis-40 space-y-1">
              <p className="text-sm font-semibold">{summary}</p>
              <p className="text-xs text-muted-foreground">
                {report
                  ? t('agentEnvironment.checkedAt', 'Last checked: {{time}}', {
                      time: new Intl.DateTimeFormat(locale, {
                        dateStyle: 'medium',
                        timeStyle: 'short'
                      }).format(report.checkedAt)
                    })
                  : t('agentEnvironment.noReport', 'No saved result on this host.')}
              </p>
            </div>
            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={onCheck}>
              <RefreshCw />
              {t('agentEnvironment.recheck', 'Check again')}
            </Button>
          </div>
        </SettingsGroup>
        {pending ? (
          <p role="status" className="text-xs text-muted-foreground">
            {operationName(pending, hostName, t)}
          </p>
        ) : null}
        {error || status.reportError ? (
          <div
            role="alert"
            className="space-y-3 rounded-lg border border-status-warning-border bg-status-warning-background p-4"
          >
            {error ? (
              <p className="text-sm text-status-warning-text wrap-anywhere">{error}</p>
            ) : null}
            {status.reportError ? (
              <p className="text-sm text-status-warning-text wrap-anywhere">{status.reportError}</p>
            ) : null}
            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={onReload}>
              {t('agentEnvironment.reload', 'Reload saved state')}
            </Button>
          </div>
        ) : null}
        {report ? (
          <>
            <p className="text-xs text-muted-foreground wrap-anywhere">{route}</p>
            <SettingsGroup>
              {report.checks.map((check) => (
                <CheckRow key={check.id} check={check} />
              ))}
            </SettingsGroup>
          </>
        ) : null}
        <AgentEnvironmentSystemChanges
          agent={agent}
          hostName={hostName}
          status={status}
          disabled={busy}
          onApply={onApply}
          onRestore={onRestore}
        />
        <details className="rounded-lg border border-border p-4">
          <summary className="cursor-pointer text-sm font-medium">
            {t('agentEnvironment.manual', 'Manual system settings')}
          </summary>
          <div className="mt-3 space-y-2 text-xs text-muted-foreground">
            <p>
              {t('agentEnvironment.manualHost', 'Make these changes on {{host}}.', {
                host: hostName
              })}
            </p>
            {report?.platform === 'darwin' ? (
              <>
                <p>
                  {t(
                    'agentEnvironment.locationPath',
                    'Location: System Settings > Privacy & Security > Location Services. Location services are never changed automatically.'
                  )}
                </p>
                <p>
                  {t(
                    'agentEnvironment.preferencesPath',
                    'Time zone: System Settings > General > Date & Time. Region and languages: System Settings > General > Language & Region.'
                  )}
                </p>
              </>
            ) : (
              <p>
                {t(
                  'agentEnvironment.manualOtherPlatform',
                  'Use this host’s system settings to review location access, time zone, region, and preferred languages. Location services are never changed automatically.'
                )}
              </p>
            )}
          </div>
        </details>
        <p className="text-xs text-muted-foreground">
          {t(
            'agentEnvironment.privacy',
            'Checks anonymously contact ipapi.co for the network exit location and the agent’s official API. No account, key, or chat content is sent. An API response confirms connectivity only, not sign-in status or model availability.'
          )}
        </p>
      </div>
    </SecuritySurface>
  )
}
