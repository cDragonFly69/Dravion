import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type {
  Page,
  FrameLocator,
  Locator,
  expect as playwrightExpect
} from '@stablyai/playwright-test'
import { verifyFullCodeLifecycle } from './full-code-workbench-lifecycle'

type WorkbenchActionsInput = {
  page: Page
  frame: FrameLocator
  surface: Locator
  project: string
  folder: string
  filePath: string
  frameUrl: string
  evidence: string
  checks: string[]
  expect: typeof playwrightExpect
}

const readWhenPresent = (filePath: string): string | null =>
  existsSync(filePath) ? readFileSync(filePath, 'utf8') : null

export async function verifyFullCodeActions({
  page,
  frame,
  surface,
  project,
  folder,
  filePath,
  frameUrl,
  evidence,
  checks,
  expect
}: WorkbenchActionsInput): Promise<string> {
  const palette = async (query: string, choice: RegExp) => {
    await frame.locator('.monaco-workbench').click({ position: { x: 350, y: 15 } })
    await page.keyboard.press('ControlOrMeta+Shift+P')
    const picker = frame.locator('.quick-input-widget')
    await expect(picker).toBeVisible()
    await picker.locator('input').fill(`>${query}`)
    await picker.getByRole('option', { name: choice }).first().click()
  }
  const openFile = async (name: string) => {
    await frame.locator('.monaco-workbench').click({ position: { x: 350, y: 15 } })
    await page.keyboard.press('ControlOrMeta+P')
    const picker = frame.locator('.quick-input-widget')
    await picker.locator('input').fill(name)
    await expect(picker.getByRole('option').filter({ hasText: name }).first()).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(frame.getByRole('textbox', { name, exact: true })).toBeAttached()
  }
  const restrictedMode = frame.getByRole('button', { name: /^Restricted Mode:/ })
  await palette('Terminal: Create New Terminal', /Terminal: Create New Terminal/)
  await frame.getByRole('button', { name: 'Trust Folder & Continue', exact: true }).click()
  await expect(restrictedMode).toBeHidden()
  checks.push('Explicitly trusted only the disposable workspace before executing code')
  const partSize = (id: string) =>
    frame.locator(`[id="workbench.parts.${id}"]`).evaluate((element) => {
      const rect = element.getBoundingClientRect()
      return { width: rect.width, height: rect.height }
    })
  for (const [name, part, dimension] of [
    ['Toggle Primary Side Bar', 'sidebar', 'width'],
    ['Toggle Panel', 'panel', 'height'],
    ['Toggle Secondary Side Bar', 'auxiliarybar', 'width']
  ] as const) {
    const before = await partSize(part)
    await frame
      .locator('.part.titlebar')
      .getByRole('button', { name: new RegExp(name) })
      .click()
    await expect.poll(async () => (await partSize(part))[dimension]).not.toEqual(before[dimension])
    await frame
      .locator('.part.titlebar')
      .getByRole('button', { name: new RegExp(name) })
      .click()
    await expect.poll(async () => (await partSize(part))[dimension]).toEqual(before[dimension])
    checks.push(name)
  }
  await frame
    .locator('.part.titlebar')
    .getByRole('button', { name: /Customize Layout/ })
    .click()
  await expect(frame.locator('.quick-input-widget')).toBeVisible()
  await page.keyboard.press('Escape')
  checks.push('Customize Layout opens native controls')
  await frame
    .locator('.part.titlebar')
    .getByRole('button', { name: /Toggle Secondary Side Bar/ })
    .click()
  await palette('Dravion Test: Verify extension host', /Dravion Test: Verify extension host/)
  await expect
    .poll(() => readWhenPresent(path.join(project, 'extension-activated.txt')))
    .toContain('Real Node extension host')
  checks.push('VSIX installed by official CLI and activated through command palette')
  const languageProof = path.join(project, 'language-service-proof.json')
  await expect.poll(() => readWhenPresent(languageProof), { timeout: 20000 }).not.toBeNull()
  const languageService = JSON.parse(readFileSync(languageProof, 'utf8'))
  writeFileSync(
    path.join(evidence, 'verification/language-service.json'),
    JSON.stringify(languageService, null, 2)
  )
  assert.equal(languageService.passed, true, languageService.error)
  checks.push('TypeScript language service completes a declared property across extension hosts')
  await palette('View: Show Extensions', /View: Show Extensions/)
  await expect(frame.locator('.extensions-viewlet')).toContainText('Dravion Workbench Verification')
  await page.screenshot({ path: path.join(evidence, 'extensions.png') })
  await palette('Terminal: Create New Terminal', /Terminal: Create New Terminal/)
  const terminal = frame.getByRole('textbox', { name: /^Terminal \d/ })
  await terminal.focus()
  await page.keyboard.type("printf 'DRAVION_TERMINAL_OK\\n' > terminal-proof.txt\n")
  await expect
    .poll(() => readWhenPresent(path.join(project, 'terminal-proof.txt')))
    .toEqual('DRAVION_TERMINAL_OK\n')
  checks.push('Integrated PTY executed a real shell command in the selected root')
  await page.screenshot({ path: path.join(evidence, 'terminal.png') })
  await palette('View: Show Explorer', /View: Show Explorer/)
  await openFile('review.ts')
  const editor = frame.locator('[id="workbench.parts.editor"] .monaco-editor').first()
  const input = frame.getByRole('textbox', { name: 'review.ts', exact: true })
  await editor.locator('.view-lines').click({ position: { x: 150, y: 10 } })
  await expect(input).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(input).toBeFocused()
  await page.keyboard.type('// Code OSS draft\n')
  await expect(surface.getByText('1 个未保存', { exact: true })).toBeVisible()
  await surface.getByRole('button', { name: 'Dravion 协作', exact: true }).click()
  await page.getByRole('button', { name: 'Code 模式', exact: true }).click()
  await expect(editor).toContainText('Code OSS draft')
  assert.equal(
    await page.locator('iframe[title="Dravion Code 工作台"]').getAttribute('src'),
    frameUrl
  )
  await surface.getByRole('button', { name: '打开文件夹…', exact: true }).click()
  await expect(
    page.getByText('Code 模式还有未保存的编辑。请先保存或撤销，再打开另一个项目。', {
      exact: true
    })
  ).toBeVisible()
  await editor.locator('.view-lines').click({ position: { x: 150, y: 10 } })
  await expect(input).toBeFocused()
  await page.keyboard.press('ControlOrMeta+S')
  await expect.poll(() => readFileSync(filePath, 'utf8')).toContain('Code OSS draft')
  checks.push(
    'Draft survives mode switching, blocks project replacement, and saves through native shortcut'
  )
  writeFileSync(filePath, 'export const revision = "external Code OSS update"\n')
  await expect(editor).toContainText('external Code OSS update')
  const latestChange = surface.getByRole('button', { name: /最近变更.*review\.ts/ })
  await expect(latestChange).toBeVisible()
  await latestChange.click()
  await expect(editor).toContainText('external Code OSS update')
  checks.push('Native file watcher reloads external changes')
  checks.push('Dravion latest-change entry opens the changed file in Code')
  await frame.getByRole('tab', { name: /^Search \(/ }).click()
  const search = frame.getByRole('textbox', { name: /Search: Type Search Term/i })
  await search.fill('external Code OSS update')
  await search.press('Enter')
  await expect(frame.locator('.search-view')).toContainText('review.ts')
  await expect(frame.locator('.search-view')).toContainText('external Code OSS update')
  await page.screenshot({ path: path.join(evidence, 'search.png') })
  checks.push('Native project search finds the externally updated file')
  await frame.getByRole('tab', { name: /^Source Control/ }).click()
  const sourceControl = frame.locator('.scm-view:not(.scm-history-view)')
  await expect(sourceControl).toContainText('review.ts')
  await sourceControl.getByRole('treeitem').filter({ hasText: 'review.ts' }).first().click()
  await expect(frame.locator('.monaco-diff-editor')).toBeVisible()
  await page.screenshot({ path: path.join(evidence, 'git-diff.png') })
  await palette('Git: Stage All Changes', /Git: Stage All Changes/)
  await expect
    .poll(() =>
      execFileSync('git', ['-C', project, 'diff', '--cached', '--name-only'], {
        encoding: 'utf8'
      })
    )
    .toContain('review.ts')
  const commitInput = sourceControl
    .locator('.scm-input textarea.inputarea, .scm-input .native-edit-context')
    .first()
  await commitInput.focus()
  await page.keyboard.type('Verify full Code workbench')
  await palette('Git: Commit Staged', /Git: Commit Staged/)
  await expect
    .poll(() =>
      execFileSync('git', ['-C', project, 'log', '-1', '--format=%s'], {
        encoding: 'utf8'
      }).trim()
    )
    .toEqual('Verify full Code workbench')
  checks.push(
    'Native Git UI displays diff, stages changes and commits in the disposable repository'
  )
  await palette('View: Show Explorer', /View: Show Explorer/)
  await openFile('debug.cjs')
  const debugEditor = frame.locator('[id="workbench.parts.editor"] .monaco-editor').first()
  await debugEditor.locator('.view-lines').click({ position: { x: 150, y: 10 } })
  await expect(frame.getByRole('textbox', { name: 'debug.cjs', exact: true })).toBeFocused()
  await page.keyboard.press('ControlOrMeta+Home')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('F9')
  await expect(debugEditor.locator('.codicon-debug-breakpoint')).toHaveCount(1)
  await palette('Debug: Start Debugging', /Debug: Start Debugging/)
  const localScope = frame.getByRole('treeitem', { name: 'Scope Local', exact: true })
  await localScope.click()
  await localScope.press('ArrowRight')
  await expect(frame.locator('.debug-viewlet')).toContainText('input', { timeout: 30_000 })
  await expect(frame.locator('.debug-viewlet')).toContainText('20')
  await page.screenshot({ path: path.join(evidence, 'debug-breakpoint.png') })
  await palette('Debug: Continue', /Debug: Continue/)
  await palette('View: Toggle Debug Console', /View: Toggle Debug Console/)
  await expect(frame.locator('.repl')).toContainText('DRAVION_DEBUG_RESULT=42')
  await expect(frame.locator('.debug-toolbar')).toBeHidden()
  checks.push(
    'Built-in Node debugger stops at a breakpoint, exposes variables, continues and exits'
  )
  await verifyFullCodeLifecycle({
    page,
    frame,
    surface,
    project,
    folder,
    evidence,
    checks,
    expect,
    palette
  })
  return folder
}
