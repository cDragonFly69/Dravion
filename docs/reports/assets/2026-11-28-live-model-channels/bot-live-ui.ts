import { copyFileSync, existsSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import type { Bot } from '../../../../src/shared/bot-types'
import type { BotChatTreeRead } from '../../../../src/shared/bots/bot-chat-tree'
import type { CcSwitchRoute } from '../../../../src/shared/cc-switch/cc-switch-types'
import { getE2ECompletedOnboardingProfile } from '../../../../tests/e2e/desktop/electron-fixtures/e2e-completed-onboarding-profile'
import { createElectronHomeIsolation } from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import {
  assertRoute,
  builtApp,
  check,
  root,
  routeOnly,
  sourceDatabase,
  type Candidate,
  type Rpc
} from './bot-live-catalog'

export function prepareBotProfile(profile: string) {
  mkdirSync(profile)
  const seed = getE2ECompletedOnboardingProfile()
  writeFileSync(
    path.join(profile, 'orca-data.json'),
    JSON.stringify({
      ...seed,
      ui: { ...seed.ui, rightSidebarOpen: false },
      settings: {
        ...seed.settings,
        telemetry: { ...seed.settings.telemetry, optedIn: false },
        theme: 'dark',
        uiLanguage: 'zh',
        experimentalAppRail: true
      }
    })
  )
  copyFileSync(path.join(root, 'package.json'), path.join(builtApp, 'package.json'))
  for (const directory of ['node_modules', 'resources', 'src', 'config', 'cloud', 'native']) {
    if (!existsSync(path.join(builtApp, directory))) {
      symlinkSync(path.join(root, directory), path.join(builtApp, directory))
    }
  }
  const isolation = createElectronHomeIsolation({
    inheritedEnv: { PATH: process.env.PATH, TMPDIR: tmpdir(), LANG: 'zh_CN.UTF-8' },
    launchEnv: {},
    extraEnv: {},
    userDataDir: profile
  })
  mkdirSync(path.join(isolation.isolatedHome, '.cc-switch'))
  // Production CC Switch readers open this target read-only; no DB or auth file is copied.
  symlinkSync(sourceDatabase, path.join(isolation.isolatedHome, '.cc-switch/cc-switch.db'))
  return isolation
}

export async function selectBotRoute(
  page: Page,
  rpc: Rpc,
  bot: Bot,
  requested: Candidate
): Promise<CcSwitchRoute> {
  await page.reload()
  await page.locator('[data-app-rail-item="account"]').click()
  await page.getByRole('menuitem', { name: /^设置/ }).click()
  await page.getByRole('button', { name: 'Bots', exact: true }).click()
  await page
    .getByRole('button', { name: new RegExp(`^${bot.name}`) })
    .last()
    .click()
  await expect(page.locator('[data-bot-settings-root]')).toBeVisible()
  await page.locator('button[data-settings-page="agent"]').click()
  await page.getByRole('button', { name: /API 提供商与模型/ }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('group', { name: 'API 供应商', exact: true })).toBeVisible()
  const providers = await page.evaluate((app) => {
    if (!window.api.ccSwitch) {
      throw new Error('CC Switch API unavailable')
    }
    return window.api.ccSwitch.list(app)
  }, requested.app)
  const duplicateIndex = providers
    .filter((provider) => provider.name === requested.providerName)
    .findIndex((provider) => provider.id === requested.providerId)
  check(duplicateIndex !== -1, 'Requested provider is absent from the rendered catalog')
  await dialog
    .getByRole('button', { name: requested.providerName, exact: true })
    .nth(duplicateIndex)
    .click()
  const options = dialog.locator('[role="option"][data-value]')
  const modelIndex = (
    await options.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute('data-value'))
    )
  ).indexOf(requested.model)
  check(modelIndex !== -1, 'Requested model is absent from the rendered picker')
  await expect(options.nth(modelIndex)).not.toHaveAttribute('aria-disabled', 'true')
  await options.nth(modelIndex).click()
  await expect(dialog.getByRole('group', { name: 'API 供应商', exact: true })).toHaveCount(0)
  const saved = (await rpc<{ bots: Bot[] }>('bots.list')).bots.find((entry) => entry.id === bot.id)
  check(
    saved?.agent === requested.app && saved.launch?.model === requested.model,
    'Bot model was not saved'
  )
  assertRoute(saved.launch.ccSwitch, requested)
  await page.getByRole('button', { name: '关闭设置', exact: true }).click()
  return routeOnly(saved.launch.ccSwitch)
}

export async function openNewBotChat(page: Page, rpc: Rpc, bot: Bot): Promise<string> {
  const entry = page.locator('[data-bot-sidebar-entry]').filter({ hasText: bot.name })
  await expect(entry).toHaveCount(1)
  await entry.locator('[data-worktree-card-surface]').first().click()
  await page.locator('[data-activity-item-id="bot-chats"]').click()
  await expect(page.getByRole('textbox', { name: '搜索聊天和工作者', exact: true })).toBeVisible()
  const before = await rpc<BotChatTreeRead>('bots.chatTree', { botId: bot.id })
  const existing = new Set(before.chats.map((chat) => chat.chatId))
  await page.getByRole('button', { name: '新建聊天', exact: true }).click()
  let sessionId: string | undefined
  await expect
    .poll(async () => {
      const tree = await rpc<BotChatTreeRead>('bots.chatTree', { botId: bot.id })
      const added = tree.chats.filter(
        (chat) => chat.origin === 'side' && !existing.has(chat.chatId)
      )
      check(added.length <= 1, 'New chat created more than one independent conversation')
      sessionId = added[0]?.liveSessionId ?? added[0]?.chatId
      return Boolean(sessionId)
    })
    .toBe(true)
  check(
    sessionId && sessionId !== bot.chatSessionId,
    'New chat did not create an independent Bot session'
  )
  await expect(page.locator('[data-native-chat-prompt-editor="true"]').last()).toBeVisible()
  return sessionId
}
