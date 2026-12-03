import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'

export async function verifySaveFlow(page: Page, app: ElectronApplication, temporary: string, evidence: string) {
  const surface = page.locator('[data-code-mode]')
  const frame = page.frameLocator('iframe[title="Tavro Code 工作台"]')
  const focus = async () => {
    const child = page.frames().find((candidate) => candidate.url().startsWith('http://127.0.0.1:'))!
    for (const target of [page, child]) {
      const cdp = await page.context().newCDPSession(target)
      await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true })
    }
  }
  await focus()
  const palette = async (query: string) => {
    await frame.locator('.command-center').click()
    const picker = frame.locator('.quick-input-widget')
    await picker.locator('input').fill(`>${query}`)
    await picker.getByRole('option').filter({ hasText: query }).first().click()
  }
  await palette('Terminal: Create New Terminal')
  await expect(frame.getByRole('button', { name: 'Trust Folder & Continue', exact: true })).toBeVisible()
  await frame.getByRole('button', { name: 'Cancel', exact: true }).click()
  const file = path.join(temporary, 'save-flow-proof.txt')
  writeFileSync(file, 'SAVED_BEFORE_EDIT\n')
  await surface.getByRole('button', { name: '刷新', exact: true }).click()
  await frame.getByRole('treeitem', { name: 'save-flow-proof.txt', exact: true }).dblclick()
  const editor = frame.locator('[id="workbench.parts.editor"] .monaco-editor').filter({ has: frame.locator('.view-lines') }).first()
  const input = editor.locator('textarea.inputarea, .native-edit-context').first()
  const edit = async (marker: string) => {
    await input.focus()
    await page.keyboard.press('ControlOrMeta+End')
    await page.keyboard.insertText(`\n${marker}\n`)
    await expect(surface).toContainText('1 个未保存 · save-flow-proof.txt')
  }
  const requestClose = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close())
  await edit('UNSAVED_CANCEL_CLOSE')
  await requestClose()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('save-flow-proof.txt')
  await expect(dialog.getByRole('button', { name: '保存全部并关闭', exact: true })).toBeVisible()
  await page.screenshot({ path: path.join(evidence, 'named-unsaved-files.png'), animations: 'disabled' })
  await dialog.getByRole('button', { name: '继续编辑', exact: true }).click()
  await expect(editor).toContainText('UNSAVED_CANCEL_CLOSE')
  assert.equal(readFileSync(file, 'utf8').includes('UNSAVED_CANCEL_CLOSE'), false)
  await surface.getByRole('button', { name: '保存全部', exact: true }).click()
  await expect.poll(() => readFileSync(file, 'utf8')).toContain('UNSAVED_CANCEL_CLOSE')
  await expect(surface.getByRole('button', { name: '保存全部', exact: true })).toHaveCount(0)
  await page.evaluate(() => {
    const target = window as unknown as { codeSaveStates: unknown[]; api: { codeServer: { onStateChanged: (cb: (state: unknown) => void) => () => void } } }
    target.codeSaveStates = []
    target.api.codeServer.onStateChanged((state) => target.codeSaveStates.push(state))
  })
  await palette('Developer: Reload Window')
  await expect.poll(() => page.evaluate(() => (window as unknown as { codeSaveStates: { phase: string }[] }).codeSaveStates.some((s) => s.phase === 'unresponsive'))).toBe(true)
  await expect(surface.getByRole('button', { name: '刷新', exact: true })).toBeEnabled({ timeout: 45_000 })
  await expect(surface.getByRole('alert')).toHaveCount(0)
  await expect(frame.getByRole('button', { name: /^Restricted Mode:/ })).toBeVisible()
  await focus()
  await expect(editor).toContainText('UNSAVED_CANCEL_CLOSE')
  await page.screenshot({ path: path.join(evidence, 'reconnected-clean.png'), animations: 'disabled' })
  await edit('SAVED_BY_CLOSE_ACTION')
  await requestClose()
  await expect(dialog).toContainText('save-flow-proof.txt')
  const closed = page.waitForEvent('close', { timeout: 20_000 })
  await dialog.getByRole('button', { name: '保存全部并关闭', exact: true }).click()
  await closed
  assert.ok(readFileSync(file, 'utf8').includes('SAVED_BY_CLOSE_ACTION'))
  return { namedDrafts: true, cancelledClosePreservesDraft: true, saveAllWritesFile: true, actualDisconnectAndReconnect: true, restrictedModePreserved: true, saveAndCloseWritesBeforeExit: true }
}
