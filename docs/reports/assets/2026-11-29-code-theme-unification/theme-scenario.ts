import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { createPickerNativeHistory } from '../2026-11-28-model-picker-repair/picker-electron-runtime'
import { createCodeThemeRuntime } from '../2026-11-28-code-themes-conversations/code-theme-runtime'
import { captureConversationIdentity } from '../2026-11-28-code-themes-conversations/code-theme-conversations'
import {
  installFixtureTheme,
  FIXTURE_THEME,
  type CodeThemeFixture,
  readThemeSetting
} from '../2026-11-28-code-themes-conversations/code-theme-fixture'
import {
  createNativeCodeActions,
  verifyExternalFile
} from '../2026-11-28-code-themes-conversations/code-theme-native'

async function palette(page: Page) {
  return page.evaluate(() => {
    const root = document.documentElement
    const chat = document.querySelector('[data-code-conversations] [data-native-chat-root]')
    const values = [
      ...['--background', '--foreground', '--popover'].map((key) =>
        getComputedStyle(root).getPropertyValue(key).trim()
      ),
      chat ? getComputedStyle(chat).backgroundColor : ''
    ]
    const normalized = values.map((value) => {
      if (!value) return null
      const context = new OffscreenCanvas(1, 1).getContext('2d')!
      context.fillStyle = value
      context.fillRect(0, 0, 1, 1)
      return [...context.getImageData(0, 0, 1, 1).data]
    })
    return {
      base: root.classList.contains('dark') ? 'dark' : 'light',
      background: normalized[0],
      foreground: normalized[1],
      popover: normalized[2],
      chat: normalized[3],
      cache: localStorage.getItem('orca.pluginAppTheme.lastApplied')
    }
  })
}

export async function verifyCodeThemeScenario(
  page: Page,
  fixture: CodeThemeFixture,
  evidence: string,
  record: Record<string, unknown>,
  checks: string[]
) {
  record.scenarioSha256 = createHash('sha256')
    .update(readFileSync(import.meta.filename))
    .digest('hex')
  const runtime = await createCodeThemeRuntime(page, fixture.temporary, evidence)
  const source = await createPickerNativeHistory(runtime)
  record.sourceSessionId = source.sessionId
  const project = path.join(fixture.temporary, 'picker-fixture-project')
  const file = path.join(project, 'external-change.ts')
  writeFileSync(file, 'export const externalChange = "BEFORE_EXTERNAL_WRITE";\n')
  const install = installFixtureTheme(fixture, project, evidence)
  const identity = await captureConversationIdentity(runtime, source.tab)
  const original = await palette(page)
  const settingsBefore = await page.evaluate(async () => {
    const settings = await window.api.settings.get()
    return { theme: settings.theme, appearance: settings.nativeChatAppearance }
  })
  await runtime.shot('01-original-collaboration')
  await page.getByRole('button', { name: 'Code 模式', exact: true }).click()
  const actions = createNativeCodeActions(page)
  await (
    await page.context().newCDPSession(page)
  ).send('Emulation.setFocusEmulationEnabled', { enabled: true })
  await actions.ready()
  await source.assertPreserved()
  await verifyExternalFile(page, file, checks)
  const snapshots: Record<string, unknown> = {}
  const assertTheme = async (name: string, base: 'dark' | 'light', color: number[]) => {
    await expect.poll(async () => (await palette(page)).background).toEqual(color)
    await expect.poll(async () => (await palette(page)).chat).toEqual(color)
    const colors = await palette(page)
    assert.equal(colors.base, base)
    assert.equal(
      colors.cache,
      original.cache,
      'Code appearance must never replace the collaboration startup cache'
    )
    record.editorIdentity = await identity.assertSame(true)
    await source.assertPreserved()
    snapshots[name] = colors
    await runtime.shot(name)
  }
  await assertTheme('02-default-dark-unified', 'dark', [31, 31, 31, 255])
  await actions.chooseTheme('Solarized Light', install.settings)
  await assertTheme('03-solarized-light-unified', 'light', [253, 246, 227, 255])
  await page.evaluate(async () => {
    const settings = await window.api.settings.get()
    await window.api.settings.set({
      theme: 'system',
      nativeChatAppearance: { ...settings.nativeChatAppearance, matchTerminalInterface: true }
    })
  })
  for (const colorScheme of ['dark', 'light'] as const) {
    await page.emulateMedia({ colorScheme })
    await expect.poll(async () => (await palette(page)).chat).toEqual([253, 246, 227, 255])
    assert.equal((await palette(page)).base, 'light')
    assert.equal(readThemeSetting(install.settings), 'Solarized Light')
  }
  await page.evaluate(async (settings) => {
    await window.api.settings.set({
      theme: settings.theme,
      nativeChatAppearance: settings.appearance
    })
  }, settingsBefore)
  await page.emulateMedia({ colorScheme: null })
  record.terminalAndSystemPreferenceIsolation = true
  await actions.surface.locator('[data-code-theme-controls]').click()
  const menu = page.getByRole('menu')
  await expect(menu).toBeVisible()
  record.menuColor = await menu.evaluate((element) =>
    getComputedStyle(element).getPropertyValue('--popover').trim()
  )
  assert.equal(
    record.menuColor,
    await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--popover').trim()
    )
  )
  await runtime.shot('04-light-menu-unified')
  await page.keyboard.press('Escape')
  await page.locator('[data-code-mode-toggle]:visible').click()
  await expect.poll(async () => (await palette(page)).background).toEqual(original.background)
  assert.equal((await palette(page)).base, original.base)
  await identity.assertSame(false)
  await runtime.shot('05-collaboration-restored')
  await page.locator('[data-code-mode-toggle]:visible').click()
  await assertTheme('06-light-mode-restored', 'light', [253, 246, 227, 255])
  await actions.chooseTheme(FIXTURE_THEME, install.settings)
  await assertTheme('07-extension-theme-unified', 'dark', [20, 34, 49, 255])
  const reload = page.waitForEvent('framenavigated', {
    predicate: (frame) => frame !== page.mainFrame() && frame.url().startsWith('http://127.0.0.1:')
  })
  await actions.palette('Developer: Reload Window')
  await reload
  await actions.ready()
  assert.equal(readThemeSetting(install.settings), FIXTURE_THEME)
  await assertTheme('08-extension-theme-reloaded', 'dark', [20, 34, 49, 255])
  const otherProject = path.join(fixture.temporary, 'other-theme-project')
  mkdirSync(otherProject)
  writeFileSync(path.join(otherProject, 'README.md'), '# Separate theme ownership\n')
  for (const root of [otherProject, project]) {
    const currentRoot = await actions.surface.locator('[data-code-project-root]').textContent()
    await actions.palette('File: Open Folder')
    const picker = actions.frame.locator('.quick-input-widget')
    await expect(picker.getByRole('button', { name: 'Open Folder', exact: true })).toBeVisible()
    await expect(picker.locator('input')).toHaveValue(`${currentRoot}/`)
    await picker.locator('input').fill(`${root}/`)
    await expect(picker.locator('input')).toHaveValue(`${root}/`)
    await picker.getByRole('button', { name: 'Open Folder', exact: true }).click()
    await expect(actions.surface.locator('[data-code-project-root]')).toHaveText(root, {
      timeout: 60_000
    })
    await actions.ready()
    await expect
      .poll(async () => (await palette(page)).background)
      .toEqual(root === project ? [20, 34, 49, 255] : [31, 31, 31, 255])
  }
  await runtime.activate(source.tab)
  await assertTheme('09-reopened-project-theme', 'dark', [20, 34, 49, 255])
  record.projectThemeOwnership = true
  const beforeForged = await palette(page)
  await page.evaluate(() =>
    window.postMessage(
      {
        channel: 'dravion:code-workbench-theme',
        sessionId: document.querySelector('iframe')?.name.replace('dravion-code-', ''),
        theme: { base: 'light', tokens: { '--background': '#ffffff', '--foreground': '#000000' } }
      },
      '*'
    )
  )
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())))
  assert.deepEqual(await palette(page), beforeForged)
  const settingsAfter = await page.evaluate(async () => {
    const settings = await window.api.settings.get()
    return { theme: settings.theme, appearance: settings.nativeChatAppearance }
  })
  assert.deepEqual(settingsAfter, settingsBefore)
  await identity.dispose()
  record.themeColors = snapshots
  record.preferenceUnchanged = true
  record.ignoredWrongSourceMessage = true
  checks.push(
    'Real Code palette matches chat canvas in default dark, Solarized Light and a local extension theme',
    'Portal menus use the same palette; collaboration colors and startup cache restore unchanged',
    'Same live editor, draft, account and history survive theme/mode switches and native reload',
    'Wrong-frame theme message is ignored; no extra model requests'
  )
  return {
    sourceSessionId: source.sessionId,
    plannedTurns: 1,
    completeScenario: true,
    themeProfile: install.profile,
    themeSettings: install.settings
  }
}
