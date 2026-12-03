import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { FIXTURE_THEME, FIXTURE_BACKGROUND, readThemeSetting } from './code-theme-fixture'

export function createNativeCodeActions(page: Page) {
  const surface = page.locator('[data-code-mode]')
  const frame = page.frameLocator('iframe[title="Dravion Code 工作台"]')
  const ready = async () => {
    await expect(frame.locator('.monaco-workbench')).toBeVisible({ timeout: 60_000 })
    await expect(surface.getByRole('button', { name: '刷新', exact: true })).toBeEnabled({
      timeout: 45_000
    })
    const url = await page.locator('iframe[title="Dravion Code 工作台"]').getAttribute('src')
    assert.ok(url && /^http:\/\/127\.0\.0\.1:\d+\//.test(url))
    const child = page.frames().find((candidate) => candidate.url() === url)
    assert.ok(child)
    await (
      await page.context().newCDPSession(child)
    ).send('Emulation.setFocusEmulationEnabled', { enabled: true })
    return url
  }
  const palette = async (query: string) => {
    await frame.locator('.monaco-workbench').click({ position: { x: 350, y: 15 } })
    await page.keyboard.press('ControlOrMeta+Shift+P')
    const picker = frame.locator('.quick-input-widget')
    await expect(picker).toBeVisible()
    await picker.locator('input').fill(`>${query}`)
    await picker.getByRole('option').filter({ hasText: query }).first().click()
  }
  const chooseTheme = async (label: string, settings: string) => {
    await surface.locator('[data-code-theme-controls]').click()
    await page.getByRole('menuitem', { name: '选择颜色主题…', exact: true }).click()
    const picker = frame.locator('.quick-input-widget')
    await expect(picker).toBeVisible()
    await picker.locator('input').fill(label)
    await picker.getByRole('option').filter({ hasText: label }).first().click()
    await expect(picker).toBeHidden()
    await expect.poll(() => readThemeSetting(settings)).toBe(label)
  }
  const editorBackground = () =>
    frame
      .locator('[id="workbench.parts.editor"] .monaco-editor')
      .first()
      .evaluate((element) => getComputedStyle(element).backgroundColor)
  const browseThemes = async () => {
    await surface.locator('[data-code-theme-controls]').click()
    await page.getByRole('menuitem', { name: '浏览并安装主题…', exact: true }).click()
    await expect(frame.locator('.extensions-viewlet .view-lines')).toHaveText('category:themes')
  }
  const searchThemes = async (query: string) => {
    await frame
      .getByRole('textbox', { name: 'Search Extensions in Marketplace', exact: true })
      .focus()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.insertText(query)
    await expect(frame.locator('.extensions-viewlet .view-lines')).toHaveText(query)
  }
  return {
    surface,
    frame,
    ready,
    palette,
    chooseTheme,
    editorBackground,
    browseThemes,
    searchThemes
  }
}

async function openEditor(page: Page, file: string) {
  const { frame } = createNativeCodeActions(page)
  await frame.locator('.monaco-workbench').click({ position: { x: 350, y: 15 } })
  await page.keyboard.press('ControlOrMeta+P')
  const picker = frame.locator('.quick-input-widget')
  await expect(picker).toBeVisible()
  await picker.locator('input').fill(path.basename(file))
  await picker
    .getByRole('option')
    .filter({ hasText: path.basename(file) })
    .first()
    .click()
  const editor = frame
    .locator('[id="workbench.parts.editor"] .monaco-editor')
    .filter({ has: frame.locator('.view-lines') })
    .first()
  return editor
}

export async function verifyExternalFile(page: Page, file: string, checks: string[]) {
  const editor = await openEditor(page, file)
  await expect(editor.locator('.view-lines')).toContainText('BEFORE_EXTERNAL_WRITE')
  writeFileSync(file, 'export const externalChange = "AFTER_EXTERNAL_WRITE";\n')
  await expect(editor.locator('.view-lines')).toContainText('AFTER_EXTERNAL_WRITE', {
    timeout: 20_000
  })
  checks.push(
    'Existing Code watcher updates an open clean editor after an external test-process file write'
  )
}

export async function verifyNativeThemes(
  page: Page,
  project: string,
  settings: string,
  temporary: string,
  evidence: string,
  checks: string[]
) {
  const actions = createNativeCodeActions(page)
  const { surface, frame, ready, palette, chooseTheme, editorBackground, browseThemes } = actions
  await chooseTheme('Solarized Light', settings)
  await expect(frame.locator('.monaco-workbench')).toHaveClass(/(?:^|\s)vs(?:\s|$)/)
  await expect.poll(editorBackground).toBe('rgb(253, 246, 227)')
  const builtInBackground = await editorBackground()
  await page.screenshot({ path: path.join(evidence, '05-native-builtin-theme.png') })
  await page.locator('[data-code-mode-toggle]:visible').click()
  await expect(surface).toBeHidden()
  await page.locator('[data-code-mode-toggle]:visible').click()
  await expect(surface).toBeVisible()
  assert.equal(readThemeSetting(settings), 'Solarized Light')
  assert.equal(await editorBackground(), builtInBackground)
  const folder = path.join(temporary, 'theme-reopen-project')
  mkdirSync(folder)
  writeFileSync(path.join(folder, 'README.md'), '# Disposable native reopen project\n')
  const reopen = async (root: string) => {
    const currentRoot = await surface.locator('[data-code-project-root]').textContent()
    await palette('File: Open Folder')
    const picker = frame.locator('.quick-input-widget')
    const open = picker.getByRole('button', { name: 'Open Folder', exact: true })
    await expect(open).toBeVisible()
    await expect(picker.locator('input')).toHaveValue(`${currentRoot}/`)
    await picker.locator('input').fill(`${root}/`)
    await open.click()
    await expect(surface.locator('[data-code-project-root]')).toHaveText(root, { timeout: 60_000 })
    return ready()
  }
  const previousUrl = await ready()
  await reopen(folder)
  const restoredUrl = await reopen(project)
  assert.notEqual(restoredUrl, previousUrl)
  assert.equal(readThemeSetting(settings), 'Solarized Light')
  await expect(frame.locator('.monaco-workbench')).toHaveClass(/(?:^|\s)vs(?:\s|$)/)
  checks.push(
    'The installed built-in Solarized Light selection survives a mode switch and reopening the original project'
  )
  await browseThemes()
  await page.screenshot({ path: path.join(evidence, '06-native-theme-marketplace-entry.png') })
  checks.push(
    'Native Browse theme extensions opens the existing Extensions view with category:themes; no marketplace installation'
  )
  await chooseTheme(FIXTURE_THEME, settings)
  await openEditor(page, path.join(project, 'external-change.ts'))
  await expect.poll(editorBackground).toBe(FIXTURE_BACKGROUND)
  const reload = page.waitForEvent('framenavigated', {
    predicate: (child) => child !== page.mainFrame() && child.url().startsWith('http://127.0.0.1:')
  })
  await palette('Developer: Reload Window')
  await reload
  await ready()
  assert.equal(readThemeSetting(settings), FIXTURE_THEME)
  await expect(frame.locator('.monaco-workbench')).toHaveClass(/\bvs-dark\b/)
  await expect.poll(editorBackground).toBe(FIXTURE_BACKGROUND)
  await page.screenshot({ path: path.join(evidence, '07-offline-vsix-theme-restored.png') })
  checks.push(
    'A synthetic local theme VSIX installs, appears in the native picker, changes rendered colors and persists after native reload'
  )
  return {
    builtin: 'Solarized Light',
    builtInBackground,
    selected: FIXTURE_THEME,
    background: FIXTURE_BACKGROUND,
    nativeMarketplaceQuery: 'category:themes',
    thirdPartyDownloaded: false,
    projectReopened: true
  }
}
