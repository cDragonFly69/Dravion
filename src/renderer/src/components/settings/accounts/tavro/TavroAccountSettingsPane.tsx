import { useState } from 'react'
import { BookOpen, Check, CircleUserRound, Files, Info, Smartphone } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useTavroProfileAuthStatusRefresh } from '@/components/tavro-profiles/use-tavro-profile-auth-status-refresh'
import { TavroProfileAvatar } from '@/components/tavro-profiles/TavroProfileAvatar'
import { cn } from '@/lib/class-names'
import { translate } from '@/i18n/i18n'
import { useIntlLocale, useTranslate, type Translate } from '@/i18n/use-translate'
import { useAppStore } from '@/store/index'
import { TavroProfileSignOutConfirmDialog } from '../../../tavro-profiles/TavroProfileSignOutConfirmDialog'
import { TavroSignInButton, TavroSignInWaitNotice } from '../../../tavro-profiles/TavroSignInProgress'
import { isTavroCloudConsoleAvailable } from '../../../../../../shared/tavro-cloud-console'
import {
  getDesktopReportingOrgIds,
  getTavroCloudTeamCapabilities
} from '../../../../../../shared/tavro-profiles/tavro-cloud-team-policy'
import { TavroConsoleRow } from './TavroConsoleRow'

export function accountStatusCopy(
  state: 'local' | 'unconfigured' | 'connected' | 'reconnect-required' | undefined,
  email: string | undefined,
  t: Translate = translate
): string {
  if (state === 'connected') {
    return email ?? t('auto.components.settings.tavroAccount.connected', 'Connected')
  }
  if (state === 'reconnect-required') {
    return t(
      'auto.components.settings.tavroAccount.reconnectRequired',
      'Your session expired. Sign in again to use cloud features.'
    )
  }
  if (state === 'unconfigured') {
    return t(
      'auto.components.settings.tavroAccount.unavailable',
      'Tavro sign-in is unavailable in this build.'
    )
  }
  if (state === 'local') {
    return t(
      'auto.components.settings.tavroAccount.signedOut',
      'Sign in to extend Tavro with cloud features, including Artifacts and Tavro Relay.'
    )
  }
  return t('auto.components.settings.tavroAccount.checking', 'Checking account status…')
}

function AccountBenefit({
  icon: Icon,
  title,
  description,
  className
}: {
  icon: typeof Files
  title: string
  description: string
  className?: string
}): React.JSX.Element {
  return (
    <div className={cn('flex items-start gap-3', className)}>
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="space-y-1">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs leading-5 text-muted-foreground">{description}</p>
      </div>
    </div>
  )
}

/** An Tavro account's row: who it is, Connected, its status line, then the row's actions. */
export function TavroAccountHeader({
  name,
  avatarUrl,
  connected,
  line,
  children
}: {
  name: string | undefined
  avatarUrl?: string
  connected: boolean
  line: string
  children: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex flex-wrap items-center gap-4">
      {connected ? (
        <TavroProfileAvatar
          name={name?.trim() || line}
          avatarUrl={avatarUrl}
          className="size-11 text-base"
        />
      ) : (
        <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <CircleUserRound className="size-5" />
        </div>
      )}
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-medium">
            {name?.trim() || t('auto.components.settings.tavroAccount.account', 'Tavro account')}
          </p>
          {connected ? (
            <Badge variant="outline" className="text-[11px] text-muted-foreground">
              <Check />
              {t('auto.components.settings.tavroAccount.connected', 'Connected')}
            </Badge>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground wrap-anywhere">{line}</p>
      </div>
      {children}
    </div>
  )
}

export function TavroAccountSettingsPane(): React.JSX.Element {
  const t = useTranslate()
  const locale = useIntlLocale()
  const authStatus = useAppStore((state) => state.tavroProfileAuthStatus)
  const signOut = useAppStore((state) => state.signOutCurrentTavroProfile)
  const [signOutOpen, setSignOutOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const connected = authStatus?.state === 'connected'
  const canConnect = authStatus?.configured === true
  const teamCapabilities = getTavroCloudTeamCapabilities(authStatus)
  const policy = teamCapabilities?.teamPolicy
  const reportingOrgIds = getDesktopReportingOrgIds(teamCapabilities)
  const reportingTeams =
    authStatus?.organizations
      ?.filter(({ orgId }) => reportingOrgIds.includes(orgId))
      .map(({ name }) => name) ?? []
  const showReporting = reportingOrgIds.length > 0
  const reportingDetails = t(
    'auto.components.settings.tavroAccount.reportingDetails',
    'Device reporting details'
  )

  useTavroProfileAuthStatusRefresh({ refreshProfile: true })

  const confirmSignOut = async (): Promise<void> => {
    if (signingOut) {
      return
    }
    setSigningOut(true)
    const result = await signOut()
    setSigningOut(false)
    if (result) {
      setSignOutOpen(false)
    }
  }

  return (
    <>
      <div className="space-y-6">
        <TavroAccountHeader
          name={authStatus?.cloud?.displayName}
          avatarUrl={authStatus?.cloud?.avatarUrl}
          connected={connected}
          line={accountStatusCopy(authStatus?.state, authStatus?.cloud?.email, t)}
        >
          {connected ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={signingOut}
              onClick={() => setSignOutOpen(true)}
            >
              {t('auto.components.settings.tavroAccount.signOut', 'Sign out')}
            </Button>
          ) : (
            <TavroSignInButton size="sm" disabled={!canConnect}>
              {authStatus?.state === 'reconnect-required'
                ? t('auto.components.settings.tavroAccount.signInAgain', 'Sign in again')
                : t('auto.components.settings.tavroAccount.signIn', 'Sign in to Tavro')}
            </TavroSignInButton>
          )}
          {connected ? null : <TavroSignInWaitNotice className="basis-full" />}
        </TavroAccountHeader>

        {policy && (
          <div className="flex items-center gap-1 text-settings-detail text-muted-foreground">
            <p>
              {t(
                'auto.components.settings.tavroAccount.managed',
                'Your team manages some Tavro settings.'
              )}
            </p>
            {showReporting && (
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={reportingDetails}
                  >
                    <Info aria-hidden className="size-3.5" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  aria-label={reportingDetails}
                  className="w-80 max-w-[calc(100vw-2rem)]"
                >
                  <div className="space-y-2 p-3 text-sm">
                    <p>
                      {reportingTeams.length === reportingOrgIds.length
                        ? t(
                            'auto.components.settings.tavroAccount.deviceReportNamedViewers',
                            'Owners and admins at {{teams}} can view reports from this device.',
                            { teams: new Intl.ListFormat(locale).format(reportingTeams) }
                          )
                        : t(
                            'auto.components.settings.tavroAccount.deviceReportViewers',
                            'Team owners and admins can view reports from this device.'
                          )}
                    </p>
                    <p>
                      {t(
                        'auto.components.settings.tavroAccount.reportingDisclosure',
                        'The Devices view shows your Tavro version, release channel, device name, platform, update status, required plugins Tavro couldn’t install, and when the device last reported.'
                      )}
                    </p>
                  </div>
                </PopoverContent>
              </Popover>
            )}
          </div>
        )}
        {isTavroCloudConsoleAvailable(authStatus) ? <TavroConsoleRow /> : null}

        <div className="space-y-4 border-t border-border/60 pt-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
            {t('auto.components.settings.tavroAccount.benefitsTitle', 'Included with your account')}
          </p>
          <div className="space-y-5">
            <div className="grid gap-5 md:grid-cols-2 md:gap-0 md:divide-x md:divide-border/60">
              <AccountBenefit
                icon={Files}
                className="md:pr-6"
                title={t('auto.components.settings.tavroAccount.artifactsTitle', 'Artifact sharing')}
                description={t(
                  'auto.components.settings.tavroAccount.artifactsDescription',
                  'Publish HTML and Markdown files, then manage every shared link from Tavro.'
                )}
              />
              <AccountBenefit
                icon={Smartphone}
                className="md:pl-6"
                title={t('auto.components.settings.tavroAccount.relayTitle', 'Tavro Relay')}
                description={t(
                  'auto.components.settings.tavroAccount.relayDescription',
                  'Connect Tavro Mobile to this desktop across cellular or any Wi-Fi.'
                )}
              />
            </div>
            {/* Put the third benefit below at full width so it cannot squeeze the existing pair. */}
            <AccountBenefit
              icon={BookOpen}
              className="border-t border-border/60 pt-5"
              title={t('auto.components.settings.tavroAccount.skillsTitle', 'Skill sharing')}
              description={t(
                'auto.components.settings.tavroAccount.skillsDescription',
                'Share one skill or a whole set behind an unlisted link, and install them on any machine you use.'
              )}
            />
          </div>
        </div>
      </div>

      <TavroProfileSignOutConfirmDialog
        open={signOutOpen}
        onOpenChange={setSignOutOpen}
        onConfirm={() => void confirmSignOut()}
        signingOut={signingOut}
      />
    </>
  )
}
