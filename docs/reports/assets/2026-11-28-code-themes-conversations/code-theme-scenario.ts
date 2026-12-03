import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import {
  createPickerNativeHistory,
  messageHistory
} from '../2026-11-28-model-picker-repair/picker-electron-runtime'
import { installFixtureTheme, type CodeThemeFixture } from './code-theme-fixture'
import { createCodeThemeRuntime } from './code-theme-runtime'
import {
  captureConversationIdentity,
  continueDockedConversation,
  FINAL_DRAFT,
  verifyDockTransitions,
  verifyNewConversation
} from './code-theme-conversations'
import {
  createNativeCodeActions,
  verifyExternalFile,
  verifyNativeThemes
} from './code-theme-native'
import { DEFAULT_LOCAL_ORCA_PROFILE_ID } from '../../../../src/shared/orca-profiles/orca-profiles'

function verifyNoSeparateAgentExtensions(fixture: CodeThemeFixture, profile: string) {
  const installed = execFileSync(
    path.join(fixture.runtime, 'lib/node'),
    [
      path.join(fixture.runtime, 'out/node/entry.js'),
      '--config',
      path.join(profile, 'config.yaml'),
      '--user-data-dir',
      path.join(profile, 'user-data'),
      '--extensions-dir',
      path.join(profile, 'extensions'),
      '--list-extensions',
      '--show-versions'
    ],
    { env: fixture.env, encoding: 'utf8', timeout: 30_000 }
  )
    .trim()
    .split(/\r?\n/)
    .sort()
  assert.deepEqual(installed, [
    'dravion-test.code-theme-verification@1.0.0',
    'dravion.dravion-workbench@1.0.0'
  ])
  const cache = path.join(
    fixture.profile,
    'profiles',
    DEFAULT_LOCAL_ORCA_PROFILE_ID,
    'code-extension-downloads'
  )
  assert.equal(existsSync(cache), false)
  assert.equal(existsSync(path.join(profile, 'default-extensions.json')), false)
  return { installed, separateAgentExtensions: false, automaticDownloadCacheCreated: false }
}

export async function verifyCodeThemeScenario(
  page: Page,
  fixture: CodeThemeFixture,
  evidence: string,
  record: Record<string, unknown>,
  checks: string[]
) {
  const runtime = await createCodeThemeRuntime(page, fixture.temporary, evidence)
  const source = await createPickerNativeHistory(runtime)
  record.sourceSessionId = source.sessionId
  const project = path.join(fixture.temporary, 'picker-fixture-project')
  const file = path.join(project, 'external-change.ts')
  writeFileSync(file, 'export const externalChange = "BEFORE_EXTERNAL_WRITE";\n')
  const themeInstall = installFixtureTheme(fixture, project, evidence)
  record.themeInstall = themeInstall
  const identity = await captureConversationIdentity(runtime, source.tab)
  await runtime.shot('01-original-conversation')
  await page.getByRole('button', { name: 'Code 模式', exact: true }).click()
  const surface = page.locator('[data-code-mode]')
  const frame = page.frameLocator('iframe[title="Dravion Code 工作台"]')
  await expect(frame.locator('.monaco-workbench')).toBeVisible({ timeout: 60_000 })
  await expect(surface.getByRole('button', { name: '刷新', exact: true })).toBeEnabled({
    timeout: 45_000
  })
  await expect(surface.locator('[data-code-project-root]')).toHaveText(project)
  await expect(surface.locator('[data-code-conversations]')).toBeVisible()
  await expect(
    surface.locator('[data-code-conversation-target]').locator(`[data-tab-id="${source.tab.id}"]`)
  ).toBeVisible()
  await source.assertPreserved()
  record.dockingIdentity = await identity.assertSame(true)
  await (
    await page.context().newCDPSession(page)
  ).send('Emulation.setFocusEmulationEnabled', { enabled: true })
  await createNativeCodeActions(page).ready()
  await runtime.shot('02-code-same-conversation')
  checks.push(
    'Same session, history, draft, Tiptap Editor, React owner and portal after entering Code'
  )
  record.dockTransitions = await verifyDockTransitions(page, runtime, source.tab, identity, checks)
  await source.assertPreserved()
  const finalHistory = await continueDockedConversation(runtime, source.tab, checks)
  record.sentEditorIdentity = await identity.assertEditorRetained(true)
  await runtime.shot('03-right-dock-scripted-reply')
  const launchSettings = await page.evaluate(async () => {
    const settings = await window.api.settings.get()
    return {
      agentDefaultSurface: settings.agentDefaultSurface,
      nativeChatProviders: { codex: settings.nativeChatProviders?.codex }
    }
  })
  record.newConversationLaunchSettings = launchSettings
  assert.equal(launchSettings.nativeChatProviders.codex, true)
  record.newConversation = await verifyNewConversation(page, runtime, source.tab, checks)
  record.returnedEditorIdentity = await identity.assertEditorRetained(true)
  await verifyExternalFile(page, file, checks)
  await runtime.shot('04-external-file-update')
  await identity.dispose()
  record.themes = await verifyNativeThemes(
    page,
    project,
    themeInstall.settings,
    fixture.temporary,
    evidence,
    checks
  )
  await runtime.activate(source.tab)
  assert.deepEqual(messageHistory(await runtime.history(source.sessionId)), finalHistory)
  await expect(runtime.editor(source.tab)).toHaveText(FINAL_DRAFT)
  assert.equal((await runtime.tabs()).filter((tab) => tab.sessionId === source.sessionId).length, 1)
  const finalSelection = await runtime.selection(source.sessionId)
  const finalOptions = await runtime.rpc<typeof source.originalOptions>('agentSession.options', {
    sessionId: source.sessionId
  })
  assert.deepEqual(finalSelection, source.originalSelection)
  assert.deepEqual(finalOptions.current, source.originalOptions.current)
  record.sharedAccountAndModel = {
    selectionBefore: source.originalSelection,
    selectionAfter: finalSelection,
    optionsBefore: source.originalOptions.current,
    optionsAfter: finalOptions.current
  }
  await runtime.shot('08-final-original-conversation')
  record.conversation = {
    sessionId: source.sessionId,
    tabId: source.tab.id,
    history: finalHistory,
    draft: FINAL_DRAFT
  }
  record.extensionIndependence = verifyNoSeparateAgentExtensions(fixture, themeInstall.profile)
  checks.push(
    'Native conversation works without Codex or Claude VS Code extensions or their download cache'
  )
  record.scenarioScope =
    'Same local session across docking, second scripted send, native theme selection/VSIX and project reopen.'
  return {
    sourceSessionId: source.sessionId,
    plannedTurns: 2,
    completeScenario: true,
    themeProfile: themeInstall.profile,
    themeSettings: themeInstall.settings
  }
}
