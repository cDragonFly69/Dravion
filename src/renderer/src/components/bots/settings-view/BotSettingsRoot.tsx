// Employee settings use the bot's existing model, schedule, files and host controls.
import { useContext, useState } from 'react'
import {
  BookOpen,
  Brain,
  Moon,
  Plug,
  Share2,
  Shield,
  Smile,
  Trash2,
  Users,
  Wrench
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { useAccessRequests } from '@/lib/bot-access-requests'
import { useAppStore } from '@/store'
import { nativeChatPermissionModeLabel } from '@/components/native-chat/session/options/controls/native-chat-permission-mode-labels'
import {
  agentChatPermissionModes,
  chatAsksNoApprovals,
  savedChatPermissionMode
} from '../../../../../shared/agent-launch/permissions/agent-chat-permission-support'
import { botMembersFrom, tidyUpSupported, type Bot } from '../../../../../shared/bot-types'
import { botTidyUp } from '../../../../../shared/bots/bot-tidy-up'
import type { BotUpdateParams } from '../../../../../shared/rpc-contract/bots-params'
import { folderWorkspaceKey } from '../../../../../shared/workspace/identity/workspace-scope'
import type { BotHome } from '../../settings/bots/bot-home-files'
import { useBotMemoryTopicCount } from '../../settings/bots/use-bot-memory-topics'
import { useBotNotificationToggles } from '../../settings/bots/use-bot-notification-toggles'
import { botSkillSourceNames, useBotOwnSkills } from '../../settings/bots/use-bot-skill-projects'
import { useBotPictureSetting } from '../../settings/bots/use-bot-picture-setting'
import { BotNameInlineEdit } from '../BotNameInlineEdit'
import { BotPictureButton } from '../BotPictureButton'
import { ACCOUNT_CONNECTORS, useBotConnectorState } from '../bot-connectors'
import { countValue, memoryValue, tidyUpValue, whoCanAskValue } from '../bot-settings-row-states'
import { useBotTools } from '../bot-tool-checks'
import { useDeleteBot } from '../use-delete-bot'
import { BotShareFlow } from '../sharing/BotShareFlow'
import { BotSharedFromLine } from './BotSharedFromLine'
import { BotSharingGroup } from './BotSharingPage'
import { BotComputerPage } from './BotComputerPage'
import type { BotSettingsPage, BotSettingsSection } from './bot-settings-place'
import { SettingsControlsOffContext, SettingsInsetGroup, SettingsInsetRow } from './BotSettingsRows'
import { BotItemsSettingsGroup } from './BotItemsSettingsGroup'
import { BotConfigurationNotice } from './BotConfigurationNotice'
import { BotAgentSettings } from '../../settings/bots/BotGeneralSettings'
import { BotWorkStatus } from './BotWorkStatus'
import { BotLibraryFiles } from './BotLibraryFiles'

type Update = (updates: BotUpdateParams['updates']) => Promise<Bot | null>

function BotSettingsSwitch(props: React.ComponentProps<typeof Switch>): React.JSX.Element {
  // Extend the pointer target into the row padding around the compact track.
  return <Switch {...props} size="compact" className="after:absolute after:-inset-2" />
}

function useAccessValues(bot: Bot): { connectors: string; whoCanAsk: string } {
  const state = useBotConnectorState(bot)
  const requests = useAccessRequests().filter(
    (request) => request.botId === bot.id && request.hostId === bot.hostId
  ).length
  const people = ACCOUNT_CONNECTORS.filter((connector) => connector.id !== 'google').reduce(
    (sum, connector) => sum + botMembersFrom(bot.members, connector.id).length,
    0
  )
  return {
    connectors: countValue(state.catalog.filter(state.added).length),
    whoCanAsk: whoCanAskValue(people, requests)
  }
}

function permissionLine(bot: Bot, t: ReturnType<typeof useTranslate>): string {
  if (chatAsksNoApprovals(bot.agent)) {
    return nativeChatPermissionModeLabel('full-access', t)
  }
  const support = agentChatPermissionModes(bot.agent)
  const mode =
    support && bot.permissionMode
      ? savedChatPermissionMode(support, bot.permissionMode)
      : bot.permissionMode
  return mode
    ? nativeChatPermissionModeLabel(mode, t)
    : t('settings.bots.permissionSameAsChats', 'Same as chats')
}

function ScheduleGroup({
  bot,
  update,
  open
}: {
  bot: Bot
  update: Update
  open: (page: BotSettingsPage) => void
}): React.JSX.Element {
  const t = useTranslate()
  const tidyUp = botTidyUp(bot)
  const tidyUpTitle = t('settings.bots.tidyUp.title', 'Memory upkeep')
  return (
    <SettingsInsetGroup title={t('bots.settingsView.schedule', 'Schedule')}>
      <SettingsInsetRow
        icon={<Moon />}
        title={tidyUpTitle}
        value={tidyUpValue(tidyUp)}
        page="tidy-up"
        onOpen={() => open('tidy-up')}
        end={
          <BotSettingsSwitch
            checked={tidyUp.on}
            aria-label={tidyUpTitle}
            onCheckedChange={() => void update({ tidyUp: { on: !tidyUp.on } })}
          />
        }
      />
    </SettingsInsetGroup>
  )
}

function SoulAndMemoryGroup({
  home,
  open
}: {
  home: BotHome
  open: (page: BotSettingsPage) => void
}): React.JSX.Element {
  const t = useTranslate()
  const topicFiles = useBotMemoryTopicCount(home)
  return (
    <SettingsInsetGroup title={t('bots.settingsView.soulAndMemory', 'Soul and memory')}>
      <SettingsInsetRow
        icon={<Smile />}
        title={t('settings.bots.soul', 'Soul')}
        page="soul"
        onOpen={() => open('soul')}
      />
      <SettingsInsetRow
        icon={<Brain />}
        title={t('settings.bots.memory', 'Memory')}
        value={memoryValue(topicFiles)}
        page="memory"
        onOpen={() => open('memory')}
      />
    </SettingsInsetGroup>
  )
}

function AccessGroup({
  bot,
  open
}: {
  bot: Bot
  open: (page: BotSettingsPage) => void
}): React.JSX.Element {
  const t = useTranslate()
  const values = useAccessValues(bot)
  const { view } = useBotTools(bot, 'finished')
  const repos = useAppStore((state) => state.repos)
  const own = useBotOwnSkills(bot)
  const skills = countValue(
    botSkillSourceNames(
      own,
      (bot.skillProjects ?? []).flatMap(
        (id) => repos.find((repo) => repo.id === id)?.displayName ?? []
      )
    ).length
  )
  return (
    <SettingsInsetGroup title={t('bots.settingsView.access', 'Access')}>
      <SettingsInsetRow
        icon={<Plug />}
        title={t('settings.bots.connectors', 'Connectors')}
        value={values.connectors}
        page="connectors"
        onOpen={() => open('connectors')}
      />
      <SettingsInsetRow
        icon={<Users />}
        title={t('bots.settingsView.whoCanAsk', 'Who can ask')}
        value={values.whoCanAsk}
        page="who-can-ask"
        onOpen={() => open('who-can-ask')}
      />
      <SettingsInsetRow
        icon={<Wrench />}
        title={t('settings.bots.tools.title', 'Tools')}
        value={
          view.status === 'ready'
            ? countValue(view.tools.own.length + view.tools.inherited.length)
            : null
        }
        page="tools"
        onOpen={() => open('tools')}
      />
      <SettingsInsetRow
        icon={<BookOpen />}
        title={t('settings.bots.skills.title', 'Skills')}
        value={skills}
        page="skills"
        onOpen={() => open('skills')}
      />
    </SettingsInsetGroup>
  )
}

function NotificationsGroup({ bot, update }: { bot: Bot; update: Update }): React.JSX.Element {
  const t = useTranslate()
  const workspaceId = folderWorkspaceKey(bot.folderWorkspaceId)
  const notificationsMuted = useAppStore(
    (s) => s.notificationsMutedByWorktree?.[workspaceId] === true
  )
  const toggleWorktreeNotificationsMuted = useAppStore((s) => s.toggleWorktreeNotificationsMuted)
  const muteLabel = t('settings.bots.muteNotifications', 'Mute notifications')
  return (
    <SettingsInsetGroup title={t('settings.bots.notifications', 'Notifications')}>
      <SettingsInsetRow
        title={muteLabel}
        detail={t(
          'settings.bots.muteNotificationsDescription',
          'Stop sending system notifications. Unread indicators still appear.'
        )}
        wrapDetail
        end={
          <BotSettingsSwitch
            checked={notificationsMuted}
            aria-label={muteLabel}
            onCheckedChange={() => toggleWorktreeNotificationsMuted(workspaceId)}
          />
        }
      />
      {useBotNotificationToggles(bot).map((toggle) => (
        <SettingsInsetRow
          key={toggle.key}
          title={toggle.label}
          end={
            <BotSettingsSwitch
              checked={bot.notifications[toggle.key]}
              aria-label={toggle.label}
              onCheckedChange={() =>
                void update({
                  notifications: {
                    ...bot.notifications,
                    [toggle.key]: !bot.notifications[toggle.key]
                  }
                })
              }
            />
          }
        />
      ))}
    </SettingsInsetGroup>
  )
}

export function BotSettingsRoot({
  bot,
  home,
  update,
  open,
  section,
  onSectionChange,
  onDeleted
}: {
  bot: Bot
  home: BotHome | null
  update: Update
  open: (page: BotSettingsPage) => void
  section: BotSettingsSection
  onSectionChange: (section: BotSettingsSection) => void
  onDeleted: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const deleteBot = useDeleteBot(bot)
  const controlsOff = useContext(SettingsControlsOffContext)
  const shareLabel = t('bots.settingsView.shareAction', 'Share')
  const [sharing, setSharing] = useState(false)
  const picture = useBotPictureSetting(bot, update)
  return (
    <>
      {sharing ? <BotShareFlow bot={bot} onClose={() => setSharing(false)} /> : null}
      <div className="rounded-lg bg-muted p-3 text-foreground">
        <div className="flex min-w-0 items-center gap-2.5">
          <fieldset disabled={controlsOff} className="contents">
            <BotPictureButton
              bot={bot}
              picture={picture}
              avatarClassName="size-12 rounded-lg text-sm"
              className="rounded-lg"
            />
          </fieldset>
          <div className="min-w-0 flex-1">
            <fieldset disabled={controlsOff} className="contents">
              <BotNameInlineEdit
                bot={bot}
                update={update}
                className="text-sm font-semibold leading-5"
              />
            </fieldset>
            <BotSharedFromLine bot={bot} />
          </div>
          <div data-slot="bot-settings-actions" className="flex shrink-0 items-center gap-0.5">
            <Tooltip>
              {/* The span keeps the tooltip on hover while the button is off (its host is offline). */}
              <TooltipTrigger asChild>
                <span className="inline-flex">
                  <Button
                    variant="muted-field-icon"
                    size="icon-sm"
                    aria-label={shareLabel}
                    disabled={controlsOff}
                    onClick={() => setSharing(true)}
                  >
                    <Share2 />
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent side="bottom">{shareLabel}</TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>
      <BotConfigurationNotice bot={bot} />
      <Tabs
        className="min-w-0"
        value={section}
        onValueChange={(value) => {
          if (value === 'details' || value === 'library' || value === 'computer') {
            onSectionChange(value)
          }
        }}
      >
        <TabsList
          className="w-full"
          aria-label={t('bots.employeeSettings.sections', 'Bot settings sections')}
        >
          <TabsTrigger value="details">{t('bots.employeeSettings.details', 'Details')}</TabsTrigger>
          <TabsTrigger value="library">{t('bots.employeeSettings.library', 'Library')}</TabsTrigger>
          <TabsTrigger value="computer">{t('bots.settingsView.computer', 'Computer')}</TabsTrigger>
        </TabsList>
        <TabsContent value="computer" className="min-w-0">
          <BotComputerPage bot={bot} folderPath={home?.folderPath ?? null} />
        </TabsContent>
        <TabsContent value="library" className="min-w-0">
          <div className="flex min-w-0 flex-col gap-3">
            <BotLibraryFiles bot={bot} available={home !== null} />
            {home ? <SoulAndMemoryGroup home={home} open={open} /> : null}
            <AccessGroup bot={bot} open={open} />
          </div>
        </TabsContent>
        <TabsContent value="details" className="min-w-0">
          <div className="flex min-w-0 flex-col gap-3">
            <fieldset disabled={controlsOff} className="min-w-0">
              <BotAgentSettings bot={bot} update={update} />
            </fieldset>
            <BotWorkStatus bot={bot} update={update} open={open} />
            <SettingsInsetGroup title={t('settings.bots.agent', 'Agent')}>
              <SettingsInsetRow
                icon={<Shield />}
                title={t('settings.bots.permissions', 'Permissions')}
                value={permissionLine(bot, t)}
                page="permissions"
                onOpen={() => open('permissions')}
              />
            </SettingsInsetGroup>
            {tidyUpSupported(bot.agent) ? (
              <ScheduleGroup bot={bot} update={update} open={open} />
            ) : null}
            <BotItemsSettingsGroup bot={bot} update={update} />
            <BotSharingGroup bot={bot} open={open} />
            <NotificationsGroup bot={bot} update={update} />
            <div>
              <Button
                variant="ghost-destructive"
                size="sm"
                disabled={controlsOff}
                onClick={() => void deleteBot().then((deleted) => deleted && onDeleted())}
              >
                <Trash2 />
                {t('bots.settingsView.deleteBot', 'Delete bot…')}
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </>
  )
}
