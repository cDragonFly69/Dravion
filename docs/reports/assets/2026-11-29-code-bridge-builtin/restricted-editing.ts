import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'

export async function verifyRestrictedEditing(page: Page, app: ElectronApplication, temporary: string, evidence: string) {
  const surface = page.locator('[data-code-mode]')
  const frame = page.frameLocator('iframe[title="Dravion Code 工作台"]')
  const child = page.frames().find((candidate) => candidate.url().startsWith('http://127.0.0.1:'))!
  for (const target of [page, child]) {
    await (await page.context().newCDPSession(target)).send('Emulation.setFocusEmulationEnabled', { enabled: true })
  }
  const palette = async (query: string) => {
    await frame.locator('.command-center').click()
    const picker = frame.locator('.quick-input-widget')
    await picker.locator('input').fill(`>${query}`)
    await picker.getByRole('option').filter({ hasText: query }).first().click()
  }
  await palette('Terminal: Create New Terminal')
  await expect(frame.getByRole('button', { name: 'Trust Folder & Continue', exact: true })).toBeVisible()
  await frame.getByRole('button', { name: 'Cancel', exact: true }).click()
  const file = path.join(temporary, 'restricted-editing-proof.txt')
  writeFileSync(file, 'SAVED_BEFORE_EDIT\n')
  await frame.getByRole('treeitem', { name: 'restricted-editing-proof.txt', exact: true }).dblclick()
  const editor = frame.locator('[id="workbench.parts.editor"] .monaco-editor').filter({ has: frame.locator('.view-lines') }).first()
  const input = editor.locator('textarea.inputarea, .native-edit-context').first()
  await input.focus()
  await page.keyboard.press('ControlOrMeta+End')
  await page.keyboard.insertText('\nUNSAVED_RESTRICTED_EDIT\n')
  await expect(surface).toContainText('1 个未保存')
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close())
  await expect(page.locator('[data-sonner-toast]')).toContainText(/Code/)
  await expect(editor).toContainText('UNSAVED_RESTRICTED_EDIT')
  assert.equal(readFileSync(file, 'utf8').includes('UNSAVED_RESTRICTED_EDIT'), false)
  await page.screenshot({ path: path.join(evidence, 'dirty-close-protected.png') })
  await input.focus()
  await page.keyboard.press('ControlOrMeta+s')
  await expect.poll(() => readFileSync(file, 'utf8')).toContain('UNSAVED_RESTRICTED_EDIT')
  await expect(surface.getByText('1 个未保存', { exact: true })).toHaveCount(0)
  await palette('Developer: Reload Window')
  await expect(surface.getByRole('button', { name: '刷新', exact: true })).toBeEnabled({ timeout: 30_000 })
  await expect(frame.getByRole('button', { name: /^Restricted Mode:/ })).toBeVisible()
  await expect(editor).toContainText('UNSAVED_RESTRICTED_EDIT')
  return { terminalTrustStillRequired: true, dirtyCloseProtected: true, savedOnDisk: true, reloadConnected: true }
}
