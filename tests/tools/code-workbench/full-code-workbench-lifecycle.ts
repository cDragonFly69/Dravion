import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import type {
  Page,
  FrameLocator,
  Locator,
  expect as playwrightExpect
} from '@stablyai/playwright-test'
import { observeCodeProcesses, remainingCodeProcesses } from './full-code-process-evidence'

type LifecycleInput = {
  page: Page
  frame: FrameLocator
  surface: Locator
  project: string
  folder: string
  evidence: string
  checks: string[]
  expect: typeof playwrightExpect
  palette: (query: string, choice: RegExp) => Promise<void>
}

export async function verifyFullCodeLifecycle({
  page,
  frame,
  surface,
  project,
  folder,
  evidence,
  checks,
  expect,
  palette
}: LifecycleInput): Promise<void> {
  const iframe = page.locator('iframe[title="Dravion Code 工作台"]')
  const originalUrl = await iframe.getAttribute('src')
  const crashed = observeCodeProcesses(project)
  const supervisor = crashed.find((row) => row.command.includes('code-server-supervisor-entry'))
  const server = crashed.find(
    (row) => row.parent === supervisor?.pid && row.command.includes('/out/node/entry.js')
  )
  assert.ok(server, 'Only crash the Code server owned by this disposable workspace.')
  assert.equal(remainingCodeProcesses([server]).length, 1)
  process.kill(server.pid, 'SIGKILL')
  const restart = surface.getByRole('button', { name: '重启 Code', exact: true })
  await expect(restart).toBeVisible({ timeout: 30_000 })
  await expect.poll(() => remainingCodeProcesses(crashed), { timeout: 15_000 }).toEqual([])
  await expect(surface.locator('[data-code-project-root]')).toHaveText(project)
  await restart.click()
  await page.getByRole('dialog').getByRole('button', { name: '重启 Code', exact: true }).click()
  await expect(surface.getByRole('button', { name: '刷新', exact: true })).toBeEnabled({
    timeout: 60_000
  })
  await expect(frame.locator('.monaco-workbench')).toBeVisible()
  await expect(surface.locator('[data-code-project-root]')).toHaveText(project)
  const recoveredUrl = await iframe.getAttribute('src')
  assert.notEqual(recoveredUrl, originalUrl)
  const recoveredFrame = page.frames().find((child) => child.url() === recoveredUrl)
  assert.ok(recoveredFrame)
  await (
    await page.context().newCDPSession(recoveredFrame)
  ).send('Emulation.setFocusEmulationEnabled', { enabled: true })
  // A new loopback authority requires native workspace trust again; never bypass it.
  await palette('Terminal: Create New Terminal', /Terminal: Create New Terminal/)
  await frame.getByRole('button', { name: 'Trust Folder & Continue', exact: true }).click()
  await expect(frame.getByRole('button', { name: /^Restricted Mode:/ })).toBeHidden()
  await palette('Dravion Test: Verify extension host', /Dravion Test: Verify extension host/)
  await page.screenshot({ path: path.join(evidence, 'recovered.png') })
  checks.push(
    'A crashed Code server restarts at the same root and restores its extension after explicit workspace trust'
  )
  const replaced = observeCodeProcesses(project)
  await palette('File: Open Folder', /File: Open Folder/)
  const picker = frame.locator('.quick-input-widget')
  await expect(picker).toBeVisible()
  await picker.locator('input').fill(`${folder}/`)
  await picker.locator('input').press('Enter')
  await expect(surface.locator('[data-code-project-root]')).toHaveText(folder, { timeout: 60_000 })
  await expect(surface.getByRole('button', { name: '刷新', exact: true })).toBeEnabled({
    timeout: 60_000
  })
  await expect(frame.locator('.monaco-workbench')).toBeVisible()
  await expect(frame.locator('.explorer-viewlet')).toContainText('plain.ts')
  await expect.poll(() => remainingCodeProcesses(replaced), { timeout: 15_000 }).toEqual([])
  const nextUrl = await iframe.getAttribute('src')
  assert.equal(new URL(nextUrl!).searchParams.get('folder'), folder)
  await page.screenshot({ path: path.join(evidence, 'native-open-folder.png') })
  checks.push(
    'Native Open Folder registers and switches the Dravion root, retiring the previous server'
  )
  writeFileSync(
    path.join(evidence, 'verification/lifecycle-processes.json'),
    `${JSON.stringify(
      {
        crashed,
        remainingAfterCrash: [],
        replaced,
        remainingAfterFolderSwitch: []
      },
      null,
      2
    )}\n`
  )
}
