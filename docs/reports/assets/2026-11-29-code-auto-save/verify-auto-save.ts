import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'

export async function verifyAutoSaveFlow(
  page: Page,
  app: ElectronApplication,
  temporary: string,
  evidence: string
) {
  const surface = page.locator('[data-code-mode]')
  const frame = page.frameLocator('iframe[title="Tavro Code 工作台"]')
  const dialog = page.getByRole('dialog')
  const requestClose = () =>
    app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close())
  const focus = async () => {
    const child = page
      .frames()
      .find((candidate) => candidate.url().startsWith('http://127.0.0.1:'))!
    for (const target of [page, child]) {
      const cdp = await page.context().newCDPSession(target)
      await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true })
      await cdp.detach()
    }
  }
  const palette = async (query: string) => {
    await frame.locator('.command-center').click()
    const picker = frame.locator('.quick-input-widget')
    await picker.locator('input').fill(`>${query}`)
    await picker.getByRole('option').filter({ hasText: query }).first().click()
  }
  const openFile = async (name: string) => {
    await frame.locator('.command-center').click()
    const picker = frame.locator('.quick-input-widget')
    await picker.locator('input').fill(name)
    await picker.getByRole('option').filter({ hasText: name }).first().click()
    await expect(frame.getByRole('tab', { name, exact: true })).toBeVisible()
  }
  const reload = async () => {
    await page.evaluate(() => {
      const target = window as any
      target.codeAutoSaveStates = []
      target.codeAutoSaveStop?.()
      target.codeAutoSaveStop = target.api.codeServer.onStateChanged((state: unknown) =>
        target.codeAutoSaveStates.push(state)
      )
    })
    await palette('Developer: Reload Window')
    await expect
      .poll(() =>
        page.evaluate(() =>
          (window as any).codeAutoSaveStates.some((state: any) => state.phase === 'unresponsive')
        )
      )
      .toBe(true)
    await expect(frame.locator('.monaco-workbench')).toBeVisible({ timeout: 45_000 })
    await expect(surface.getByRole('button', { name: '刷新', exact: true })).toBeEnabled({
      timeout: 45_000
    })
    await expect(frame.getByRole('button', { name: /^Restricted Mode:/ })).toBeVisible()
    await focus()
    const trustPrompt = frame.getByRole('button', { name: 'Trust Folder & Continue', exact: true })
    if (await trustPrompt.isVisible())
      await frame.getByRole('button', { name: 'Cancel', exact: true }).click()
  }
  await focus()
  await expect(frame.getByRole('button', { name: /^Restricted Mode:/ })).toBeVisible()
  await page.addLocatorHandler(
    frame.getByRole('button', { name: 'Trust Folder & Continue', exact: true }),
    async () => {
      await frame.getByRole('button', { name: 'Cancel', exact: true }).click()
    }
  )
  const profiles = path.join(temporary, 'profile/profiles/local-default/code-workbench')
  const settings = readdirSync(profiles, { recursive: true })
    .map(String)
    .filter((name) => name.endsWith('user-data/User/settings.json'))
  assert.equal(settings.length, 1)
  const settingsFile = path.join(profiles, settings[0])
  const initial = JSON.parse(readFileSync(settingsFile, 'utf8'))
  assert.equal(initial['files.autoSave'], undefined)
  const file = path.join(temporary, 'auto-save-proof.txt')
  writeFileSync(file, 'SAVED_BEFORE_EDIT\n')
  await surface.getByRole('button', { name: '刷新', exact: true }).click()
  await openFile('auto-save-proof.txt')
  const editor = frame
    .locator('[id="workbench.parts.editor"] .monaco-editor')
    .filter({ has: frame.locator('.view-lines') })
    .first()
  const input = editor.locator('textarea.inputarea, .native-edit-context').first()
  const edit = async (marker: string) => {
    await input.focus()
    await page.keyboard.press('ControlOrMeta+End')
    await page.keyboard.insertText(`\n${marker}\n`)
    await expect(editor).toContainText(marker)
    await expect(surface.getByRole('button', { name: '保存全部', exact: true })).toBeVisible()
  }
  const clean = async () => {
    await expect(surface.getByRole('button', { name: '保存全部', exact: true })).toHaveCount(0)
  }
  const saved = async (marker: string) => {
    await expect.poll(() => readFileSync(file, 'utf8'), { timeout: 10_000 }).toContain(marker)
    await clean()
  }
  const cancelClose = async (label: string) => {
    await requestClose()
    await expect(dialog).toContainText(label, { timeout: 10_000 })
    await dialog.getByRole('button', { name: '继续编辑', exact: true }).click()
  }
  const started = performance.now()
  await edit('SAVED_WITHOUT_SHORTCUT')
  await saved('SAVED_WITHOUT_SHORTCUT')
  const firstSaveMs = Math.round(performance.now() - started)
  await page.screenshot({ path: path.join(evidence, 'auto-saved.png'), animations: 'disabled' })
  await reload()
  await edit('SAVED_AFTER_RELOAD')
  await saved('SAVED_AFTER_RELOAD')

  writeFileSync(settingsFile, JSON.stringify({ ...initial, 'files.autoSave': 'off' }))
  await reload()
  await edit('MANUAL_MODE_RETAINS_DRAFT')
  await cancelClose('auto-save-proof.txt')
  assert.equal(readFileSync(file, 'utf8').includes('MANUAL_MODE_RETAINS_DRAFT'), false)
  await page.screenshot({
    path: path.join(evidence, 'manual-setting-respected.png'),
    animations: 'disabled'
  })
  await surface.getByRole('button', { name: '保存全部', exact: true }).click()
  await saved('MANUAL_MODE_RETAINS_DRAFT')

  writeFileSync(settingsFile, JSON.stringify(initial))
  mkdirSync(path.join(temporary, '.vscode'), { recursive: true })
  const workspaceSettings = path.join(temporary, '.vscode/settings.json')
  writeFileSync(workspaceSettings, JSON.stringify({ 'files.autoSave': 'off' }))
  await reload()
  await edit('WORKSPACE_MANUAL_MODE')
  await cancelClose('auto-save-proof.txt')
  assert.equal(readFileSync(file, 'utf8').includes('WORKSPACE_MANUAL_MODE'), false)
  await surface.getByRole('button', { name: '保存全部', exact: true }).click()
  await saved('WORKSPACE_MANUAL_MODE')
  rmSync(workspaceSettings)
  await reload()

  await edit('UNSAVED_WHILE_DISK_CHANGED')
  writeFileSync(file, 'EXTERNAL_CHANGE_MUST_SURVIVE\n')
  await expect(frame.locator('body')).toContainText(/Failed to save|newer/)
  await cancelClose('auto-save-proof.txt')
  assert.equal(readFileSync(file, 'utf8'), 'EXTERNAL_CHANGE_MUST_SURVIVE\n')
  await page.screenshot({
    path: path.join(evidence, 'conflict-protected.png'),
    animations: 'disabled'
  })
  await palette('File: Revert File')
  await clean()
  await expect(editor).toContainText('EXTERNAL_CHANGE_MUST_SURVIVE')

  await edit('WRITE_FAILURE_RETAINS_DRAFT')
  rmSync(file)
  mkdirSync(file)
  await expect(frame.locator('body')).toContainText(/Failed to save/)
  await cancelClose('auto-save-proof.txt')
  await expect(editor).toContainText('WRITE_FAILURE_RETAINS_DRAFT')
  await page.screenshot({
    path: path.join(evidence, 'write-failure-protected.png'),
    animations: 'disabled'
  })
  rmSync(file, { recursive: true })
  writeFileSync(file, 'EXTERNAL_CHANGE_MUST_SURVIVE\n')
  await palette('File: Revert File')
  await clean()

  await palette('File: New Untitled Text File')
  await edit('UNTITLED_RETAINS_DRAFT')
  await cancelClose('Untitled')
  await expect(editor).toContainText('UNTITLED_RETAINS_DRAFT')
  await page.screenshot({
    path: path.join(evidence, 'untitled-protected.png'),
    animations: 'disabled'
  })
  await palette('View: Close Editor')
  await frame.getByRole('button', { name: /Don't Save/ }).click()
  await clean()
  await openFile('auto-save-proof.txt')
  await edit('AUTO_SAVED_BEFORE_IMMEDIATE_CLOSE')
  assert.equal(readFileSync(file, 'utf8').includes('AUTO_SAVED_BEFORE_IMMEDIATE_CLOSE'), false)
  const closed = page.waitForEvent('close', { timeout: 15_000 })
  const outcome = Promise.race([
    closed.then(() => 'closed'),
    dialog
      .waitFor({ state: 'visible', timeout: 15_000 })
      .then(() => 'prompt')
      .catch((error) => {
        if (page.isClosed()) return 'closed'
        throw error
      })
  ])
  await requestClose()
  assert.equal(
    await outcome,
    'closed',
    'Immediate close must wait for native auto-save without a save prompt.'
  )
  await closed
  assert.ok(readFileSync(file, 'utf8').includes('AUTO_SAVED_BEFORE_IMMEDIATE_CLOSE'))
  const finalSettings = JSON.parse(readFileSync(settingsFile, 'utf8'))
  assert.equal(finalSettings['files.autoSave'], undefined)
  assert.equal(finalSettings['workbench.colorTheme'], 'Solarized Light')
  assert.equal(finalSettings['editor.fontSize'], 18)
  return {
    firstSaveMs,
    existingProfileAutoSave: true,
    reloadPreservesAutoSave: true,
    globalOffRespected: true,
    workspaceOffRespected: true,
    diskConflictPreserved: true,
    writeFailurePreservesDraft: true,
    untitledPreserved: true,
    immediateCloseWaitsForAutoSave: true,
    existingSettingsPreserved: true,
    restrictedModePreserved: true
  }
}
