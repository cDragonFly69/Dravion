import assert from 'node:assert/strict'
import {
  cpSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  symlinkSync,
  unlinkSync,
  writeFileSync
} from 'node:fs'
import path from 'node:path'
import { expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'

export function holdBridgeActivation(application: string, temporary: string) {
  const resources = path.join(application, 'resources')
  unlinkSync(resources)
  mkdirSync(resources)
  for (const entry of readdirSync('resources')) {
    const destination = path.join(resources, entry)
    if (entry === 'code-workbench-extension')
      cpSync(path.resolve('resources', entry), destination, { recursive: true })
    else symlinkSync(path.resolve('resources', entry), destination)
  }
  const marker = path.join(temporary, 'allow-bridge-activation')
  const source = path.join(resources, 'code-workbench-extension/extension.cjs')
  writeFileSync(
    source,
    `${readFileSync(source, 'utf8')}\nmodule.exports.activate = context => require('node:fs').existsSync(${JSON.stringify(marker)}) ? activate(context) : undefined\n`
  )
  return marker
}

export async function verifyCleanQuit(page: Page, app: ElectronApplication) {
  const closed = page.waitForEvent('close', { timeout: 15_000 })
  await app.evaluate(({ app }) => {
    setTimeout(() => app.quit(), 0)
  })
  await closed
  await expect.poll(() => app.process().exitCode, { timeout: 30_000 }).toBe(0)
  return { windowClosed: true, exitCode: app.process().exitCode }
}

export async function verifyExitRecovery(
  page: Page,
  app: ElectronApplication,
  temporary: string,
  evidence: string,
  marker: string,
  baseline: boolean
) {
  const surface = page.locator('[data-code-mode]')
  const iframe = page.locator('iframe[title="Dravion Code 工作台"]')
  const frame = page.frameLocator('iframe[title="Dravion Code 工作台"]')
  const originalUrl = await iframe.getAttribute('src')
  if (baseline) {
    await surface.getByRole('button', { name: '切换侧边栏', exact: true }).click()
    await expect(surface.getByRole('alert')).toContainText('The Code extension is not ready')
  } else {
    await expect(surface.getByRole('button', { name: '重启 Code', exact: true })).toBeVisible({
      timeout: 40_000
    })
  }
  const child = page.frames().find((f) => f.url() === originalUrl)!
  await (
    await page.context().newCDPSession(page)
  ).send('Emulation.setFocusEmulationEnabled', { enabled: true })
  await (
    await page.context().newCDPSession(child)
  ).send('Emulation.setFocusEmulationEnabled', { enabled: true })
  await frame.getByRole('treeitem').filter({ hasText: 'README.md' }).first().dblclick()
  const editor = frame
    .locator('[id="workbench.parts.editor"] .monaco-editor')
    .filter({ has: frame.locator('.view-lines') })
    .first()
  const input = editor.locator('textarea.inputarea, .native-edit-context').first()
  await input.focus()
  await page.keyboard.press('ControlOrMeta+End')
  await page.keyboard.insertText('\nUNSAVED_EXIT_RECOVERY\n')
  await expect(editor).toContainText('UNSAVED_EXIT_RECOVERY')
  const requestClose = () =>
    app.evaluate(({ BrowserWindow }) => {
      BrowserWindow.getAllWindows()[0].close()
    })
  await requestClose()
  await expect(page.locator('[data-sonner-toast]')).toContainText(/Code/)
  assert.equal(await iframe.getAttribute('src'), originalUrl)
  await expect(editor).toContainText('UNSAVED_EXIT_RECOVERY')
  if (baseline) {
    // Wait through the new readiness deadline without injecting a successful state.
    await page.waitForTimeout(31_000)
    await expect(surface.getByRole('button', { name: '重启 Code', exact: true })).toHaveCount(0)
    await expect(surface.getByRole('button', { name: '刷新', exact: true })).toBeDisabled()
    await page.screenshot({ path: path.join(evidence, 'blocked-without-recovery.png') })
    return { reproduced: true, editableDraftPreserved: true, recoveryAvailable: false }
  }
  const restart = surface.getByRole('button', { name: '重启 Code', exact: true })
  await expect(restart).toBeVisible({ timeout: 40_000 })
  await expect(surface.getByRole('alert')).toContainText('Code 工作台未连接')
  await expect(surface.getByRole('button', { name: '刷新', exact: true })).toBeDisabled()
  await page.screenshot({ path: path.join(evidence, 'connection-recovery.png') })
  await restart.click()
  await page.getByRole('dialog').getByRole('button', { name: '取消', exact: true }).click()
  assert.equal(await iframe.getAttribute('src'), originalUrl)
  await expect(editor).toContainText('UNSAVED_EXIT_RECOVERY')
  await input.focus()
  await page.keyboard.press('ControlOrMeta+s')
  const file = path.join(temporary, 'picker-fixture-project/README.md')
  await expect.poll(() => readFileSync(file, 'utf8')).toContain('UNSAVED_EXIT_RECOVERY')
  writeFileSync(marker, 'Allow the synthetic activation failure to recover.\n')
  await restart.click()
  await page.getByRole('dialog').getByRole('button', { name: '重启 Code', exact: true }).click()
  await expect(surface.getByRole('button', { name: '刷新', exact: true })).toBeEnabled({
    timeout: 60_000
  })
  assert.notEqual(await iframe.getAttribute('src'), originalUrl)
  await expect(surface.getByRole('alert')).toHaveCount(0)
  await frame.getByRole('treeitem').filter({ hasText: 'README.md' }).first().dblclick()
  await expect(editor).toContainText('UNSAVED_EXIT_RECOVERY')
  const restoredUrl = await iframe.getAttribute('src')
  const restoredFrame = page.frames().find((f) => f.url() === restoredUrl)!
  await (
    await page.context().newCDPSession(restoredFrame)
  ).send('Emulation.setFocusEmulationEnabled', { enabled: true })
  await input.focus()
  await page.keyboard.press('ControlOrMeta+End')
  await page.keyboard.insertText('\nSECOND_UNSAVED_DRAFT\n')
  await expect(surface).toContainText('1 个未保存')
  await requestClose()
  await expect(editor).toContainText('SECOND_UNSAVED_DRAFT')
  assert.equal(readFileSync(file, 'utf8').includes('SECOND_UNSAVED_DRAFT'), false)
  await page.screenshot({ path: path.join(evidence, 'dirty-close-blocked.png') })
  await input.focus()
  await page.keyboard.press('ControlOrMeta+s')
  await expect.poll(() => readFileSync(file, 'utf8')).toContain('SECOND_UNSAVED_DRAFT')
  await expect(surface.getByText('1 个未保存', { exact: true })).toHaveCount(0)
  await page.screenshot({ path: path.join(evidence, 'saved-ready-to-quit.png') })
  // The Electron close event can wait on inherited pipes; verify the actual process exit.
  await verifyCleanQuit(page, app)
  return {
    reproduced: true,
    recoveryAvailable: true,
    cancelPreservedDraft: true,
    savedBeforeRecovery: true,
    recoveredSameFolder: true,
    dirtyCloseBlocked: true,
    cleanQuitSucceeded: true
  }
}
