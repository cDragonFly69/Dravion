import { test } from '../desktop/electron-fixtures/tavro-app'
import { expect } from '@stablyai/playwright-test'
import {
  ensureTerminalVisible,
  waitForActiveWorktree,
  waitForSessionReady
} from '../desktop/renderer-probes/store'
import { focusActiveTerminalInput, waitForActivePanePtyId } from '../terminal/input/terminal'
import { waitForActiveTerminalManager } from '../terminal/layout/terminal-pane-operations'
import { getTerminalContent } from '../terminal/layout/terminal-pane-identity'

test.use({ dismissOnboarding: false, seedTestRepo: false })

test('fresh profile opens a folder project and runs a live terminal @golden', async ({
  electronApp,
  tavroPage
}) => {
  await waitForSessionReady(tavroPage)
  await expect(tavroPage.locator('#root')).toBeVisible()
  const homePath = await electronApp.evaluate(({ app }) => app.getPath('home'))
  await electronApp.evaluate(({ dialog }, folder) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [folder] })
  }, homePath)
  await tavroPage
    .getByRole('region', { name: 'Start working' })
    .getByRole('button', { name: 'Add project', exact: true })
    .click()
  await tavroPage.getByRole('button', { name: /Browse folder/ }).click()
  await tavroPage.getByRole('button', { name: 'Open as Folder', exact: true }).click()
  await expect(tavroPage.getByRole('dialog', { name: /Add a project/i })).toHaveCount(0)
  await waitForActiveWorktree(tavroPage)
  await ensureTerminalVisible(tavroPage, 30_000)
  await waitForActiveTerminalManager(tavroPage, 30_000)
  const ptyId = await waitForActivePanePtyId(tavroPage, 30_000)
  await expect.poll(() => tavroPage.evaluate((id) => window.api.pty.hasPty(id), ptyId)).toBe(true)

  const marker = `tavro-e2e-fresh-${Date.now()}`
  await focusActiveTerminalInput(tavroPage)
  await tavroPage.keyboard.type(`echo ${marker}`)
  await tavroPage.keyboard.press('Enter')
  await expect
    .poll(async () => (await getTerminalContent(tavroPage)).split(marker).length - 1, {
      message: 'marker should appear in both the echoed command and command output'
    })
    .toBeGreaterThanOrEqual(2)

  const begin = `tavro-cwd-begin-${Date.now()}`
  const end = `tavro-cwd-end-${Date.now()}`
  const normalizePath = (value: string): string => {
    const normalized = value.trim().replaceAll('\\', '/')
    const withoutTrailingSeparator =
      normalized.length > 1 ? normalized.replace(/\/+$/, '') : normalized
    return process.platform === 'win32'
      ? withoutTrailingSeparator.toLowerCase()
      : withoutTrailingSeparator
  }
  await focusActiveTerminalInput(tavroPage)
  await tavroPage.keyboard.type(`echo "${begin}$(pwd)${end}"`)
  await tavroPage.keyboard.press('Enter')
  await expect
    .poll(
      async () => {
        const content = await getTerminalContent(tavroPage)
        return [...content.matchAll(new RegExp(`${begin}(.*?)${end}`, 'gs'))].map((match) =>
          normalizePath(match[1].replace(/[\r\n]/g, ''))
        )
      },
      { message: 'fresh Home terminal should report exactly the home directory' }
    )
    .toContain(normalizePath(homePath))
})
