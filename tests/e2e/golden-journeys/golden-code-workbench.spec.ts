import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/tavro-app'
import { activateGoldenWorktree } from './golden-source-control'

const SOURCE = `export type ReviewChange = {
  path: string
  author: 'agent' | 'you'
  additions: number
  deletions: number
}

/** Keep each change attached to the project that owns it. */
export function summarizeChanges(changes: readonly ReviewChange[]) {
  return changes.reduce(
    (summary, change) => ({
      files: summary.files + 1,
      additions: summary.additions + change.additions,
      deletions: summary.deletions + change.deletions
    }),
    { files: 0, additions: 0, deletions: 0 }
  )
}

export const reviewChanges: ReviewChange[] = [
  { path: 'src/workspace.ts', author: 'agent', additions: 12, deletions: 3 },
  { path: 'src/search.ts', author: 'you', additions: 4, deletions: 1 }
]

export const summary = summarizeChanges(reviewChanges)
`

test('@golden Code mode opens the workspace, searches, saves and observes external edits', async ({
  electronApp,
  tavroPage,
  seededRepoPath,
  testRepoPath
}, testInfo) => {
  const filePath = path.join(seededRepoPath, 'code-review.ts')
  writeFileSync(filePath, SOURCE)
  await tavroPage.setViewportSize({ width: 1440, height: 960 })
  await activateGoldenWorktree(tavroPage, testRepoPath, seededRepoPath)
  await tavroPage.evaluate(() => window.__store!.getState().updateSettings({ uiLanguage: 'zh' }))
  expect(
    await electronApp.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((window) => !window.isVisible())
    )
  ).toBe(true)
  const errors: string[] = []
  tavroPage.on('pageerror', (error) => errors.push(error.message))
  tavroPage.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text())
    }
  })
  try {
    await tavroPage.getByRole('button', { name: 'Code 模式', exact: true }).click()
    const frame = tavroPage.frameLocator('iframe[title="Dravion Code 工作台"]')
    await expect(frame.locator('.monaco-workbench')).toBeVisible({ timeout: 30_000 })
    // Hidden Electron windows have no OS focus; enable the same input context as a visible editor.
    const workbenchUrl = await tavroPage
      .locator('iframe[title="Dravion Code 工作台"]')
      .getAttribute('src')
    const workbench = tavroPage.frames().find((child) => child.url() === workbenchUrl)
    expect(workbench).toBeDefined()
    const pageFocus = await tavroPage.context().newCDPSession(tavroPage)
    await pageFocus.send('Emulation.setFocusEmulationEnabled', { enabled: true })
    const editorFocus = await tavroPage.context().newCDPSession(workbench!)
    await editorFocus.send('Emulation.setFocusEmulationEnabled', { enabled: true })
    await expect(tavroPage.getByRole('status').filter({ hasText: '正在打开' })).toHaveCount(0, {
      timeout: 30_000
    })
    const fileRow = frame.getByRole('treeitem').filter({ hasText: 'code-review.ts' }).first()
    await expect(fileRow).toBeVisible()
    await fileRow.dblclick()
    const editor = frame
      .locator('.monaco-editor')
      .filter({ has: frame.locator('.view-lines') })
      .first()
    await expect(editor).toContainText('summarizeChanges')
    await tavroPage.screenshot({ path: testInfo.outputPath('code-workbench.png') })
    const editorInput = editor.locator('textarea.inputarea, .native-edit-context').first()
    await editorInput.focus()
    await tavroPage.keyboard.press('ControlOrMeta+P')
    const quickOpen = frame.locator('.quick-input-widget')
    await expect(quickOpen).toBeVisible()
    await quickOpen.locator('input').fill('code-review')
    await expect(quickOpen.locator('.quick-input-list')).toContainText('code-review.ts')
    await tavroPage.keyboard.press('Escape')
    await editorInput.focus()
    await tavroPage.keyboard.press('ControlOrMeta+End')
    await tavroPage.keyboard.type('\n// Reviewed in Dravion Code\n')
    await expect(tavroPage.getByText('1 个未保存', { exact: true })).toBeVisible()
    await tavroPage.keyboard.press('ControlOrMeta+S')
    await expect.poll(() => readFileSync(filePath, 'utf8')).toContain('Reviewed in Dravion Code')
    await expect(tavroPage.getByText('1 个未保存', { exact: true })).toHaveCount(0)
    const frameUrl = await tavroPage
      .locator('iframe[title="Dravion Code 工作台"]')
      .getAttribute('src')
    await tavroPage
      .locator('[data-code-mode]')
      .getByRole('button', { name: 'Dravion 协作', exact: true })
      .click()
    await tavroPage.getByRole('button', { name: 'Code 模式', exact: true }).click()
    expect(await tavroPage.locator('iframe[title="Dravion Code 工作台"]').getAttribute('src')).toBe(
      frameUrl
    )
    await expect(editor).toContainText('Reviewed in Dravion Code')
    writeFileSync(
      filePath,
      readFileSync(filePath, 'utf8').replace('additions: 12', 'additions: 24')
    )
    await expect(editor).toContainText(/additions:\s*24/, { timeout: 15_000 })
    await expect(tavroPage.getByRole('button', { name: /最近变更.*code-review.ts/ })).toBeVisible()
    await tavroPage.screenshot({ path: testInfo.outputPath('code-external-change.png') })
    await editorInput.focus()
    await tavroPage.keyboard.press('ControlOrMeta+Shift+F')
    const search = frame.getByRole('textbox', { name: /Search: Type Search Term/i })
    await search.fill('summarizeChanges')
    await search.press('Enter')
    await expect(frame.locator('.search-view')).toContainText('code-review.ts', { timeout: 10_000 })
    await tavroPage.screenshot({ path: testInfo.outputPath('code-search.png') })
    await editorInput.focus()
    await tavroPage.keyboard.press('ControlOrMeta+End')
    await tavroPage.keyboard.type('// Unsaved human draft\n')
    await expect(tavroPage.getByText('1 个未保存', { exact: true })).toBeVisible()
    writeFileSync(filePath, `${readFileSync(filePath, 'utf8')}// External agent edit\n`)
    await tavroPage.keyboard.press('ControlOrMeta+S')
    await expect(frame.locator('.notifications-toasts')).toContainText(
      /Failed to save|modified|磁盘文件/,
      { timeout: 10_000 }
    )
    expect(readFileSync(filePath, 'utf8')).toContain('External agent edit')
    expect(readFileSync(filePath, 'utf8')).not.toContain('Unsaved human draft')
    await expect(tavroPage.getByText('1 个未保存', { exact: true })).toBeVisible()
    await tavroPage.screenshot({ path: testInfo.outputPath('code-conflict.png') })
    await editorInput.focus()
    await tavroPage.keyboard.press('ControlOrMeta+Shift+P')
    await quickOpen.locator('input').fill('>File: Revert File')
    await quickOpen.getByRole('option', { name: 'File: Revert File', exact: true }).click()
    await expect(tavroPage.getByText('1 个未保存', { exact: true })).toHaveCount(0)
    await expect(editor).toContainText('External agent edit')
  } finally {
    await testInfo.attach('renderer-errors', {
      body: JSON.stringify(errors, null, 2),
      contentType: 'application/json'
    })
  }
})
