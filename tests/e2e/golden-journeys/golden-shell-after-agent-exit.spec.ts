import { test } from '../desktop/electron-fixtures/tavro-app'
import { expect } from '@stablyai/playwright-test'
import {
  configureGoldenStubAgent,
  getGoldenStubAgentLaunchEnv,
  GOLDEN_STUB_EXIT_MARKER,
  launchGoldenStubAgentFromNewTab
} from './golden-stub-agent'
import {
  ensureTerminalVisible,
  waitForActiveWorktree,
  waitForSessionReady
} from '../desktop/renderer-probes/store'
import { waitForRestoredTerminalInputReady } from '../terminal/readiness/restored-terminal-input-readiness'
import { focusActiveTerminalInput, waitForActivePanePtyId } from '../terminal/input/terminal'
import { waitForTerminalOutput } from '../terminal/layout/terminal-pane-operations'

test.use({ launchEnv: getGoldenStubAgentLaunchEnv() })

// Split the marker so terminal input echo cannot impersonate successful shell execution.
function buildSplitMarkerEcho(prefix: string, suffix: string): { command: string; marker: string } {
  const command =
    process.platform === 'win32'
      ? `Write-Output ('${prefix}' + '${suffix}')`
      : `echo "${prefix}""${suffix}"`
  return { command, marker: `${prefix}${suffix}` }
}

test('opens a clean live shell after an agent exits', async ({ tavroPage }) => {
  await waitForSessionReady(tavroPage)
  await waitForActiveWorktree(tavroPage)
  await ensureTerminalVisible(tavroPage)
  await configureGoldenStubAgent(tavroPage)
  await launchGoldenStubAgentFromNewTab(tavroPage)

  await tavroPage.keyboard.type('exit')
  await tavroPage.keyboard.press('Enter')
  await waitForTerminalOutput(tavroPage, GOLDEN_STUB_EXIT_MARKER, 15_000)

  const tabsBeforeShell = await tavroPage.locator('[data-testid="sortable-tab"]').count()
  await tavroPage.getByRole('button', { name: 'New tab' }).click({ force: true })
  await tavroPage
    .getByRole('menu')
    .getByRole('button', { name: /New Terminal/i })
    .first()
    .click({ force: true })
  await expect(tavroPage.locator('[data-testid="sortable-tab"]')).toHaveCount(tabsBeforeShell + 1)
  const shellPtyId = await waitForActivePanePtyId(tavroPage)
  // A bound pane can precede transport readiness; wait or marker keystrokes may be dropped.
  expect(await waitForRestoredTerminalInputReady(tavroPage, shellPtyId)).toBe(true)

  const afterAgent = buildSplitMarkerEcho('after-', 'agent')
  await focusActiveTerminalInput(tavroPage)
  await tavroPage.keyboard.type(afterAgent.command)
  await tavroPage.keyboard.press('Enter')
  await waitForTerminalOutput(tavroPage, afterAgent.marker, 15_000)

  const afterShiftEnter = buildSplitMarkerEcho('after-shift-', 'enter')
  await tavroPage.keyboard.press('Shift+Enter')
  await tavroPage.keyboard.type(afterShiftEnter.command)
  await tavroPage.keyboard.press('Enter')
  await waitForTerminalOutput(tavroPage, afterShiftEnter.marker, 15_000)
  await expect(tavroPage.locator('[data-testid="sortable-tab"]')).toHaveCount(tabsBeforeShell + 1)
})
