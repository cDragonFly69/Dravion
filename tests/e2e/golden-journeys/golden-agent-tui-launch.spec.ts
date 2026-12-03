import { test } from '../desktop/electron-fixtures/tavro-app'
import { expect } from '@stablyai/playwright-test'
import {
  configureGoldenStubAgent,
  getGoldenStubAgentLaunchEnv,
  launchGoldenStubAgentFromNewTab
} from './golden-stub-agent'
import {
  ensureTerminalVisible,
  waitForActiveWorktree,
  waitForSessionReady
} from '../desktop/renderer-probes/store'
import { focusActiveTerminalInput } from '../terminal/input/terminal'
import { getTerminalContent } from '../terminal/layout/terminal-pane-identity'

test.use({ launchEnv: getGoldenStubAgentLaunchEnv() })

test('launches an agent TUI with a live multiline composer', async ({ tavroPage }) => {
  await waitForSessionReady(tavroPage)
  await waitForActiveWorktree(tavroPage)
  await ensureTerminalVisible(tavroPage)
  await configureGoldenStubAgent(tavroPage)
  await launchGoldenStubAgentFromNewTab(tavroPage)

  const activeTab = tavroPage.locator('[data-testid="sortable-tab"][data-active="true"]')
  await expect(activeTab).toHaveAttribute('data-tab-title', /Codex|Golden Stub Agent/i)

  await focusActiveTerminalInput(tavroPage)
  await tavroPage.keyboard.type('hello from e2e')
  await tavroPage.keyboard.press('Shift+Enter')
  await tavroPage.keyboard.type('second line')

  await expect
    .poll(() => getTerminalContent(tavroPage), { timeout: 10_000 })
    .toContain('> hello from e2e\r\n  second line')
  expect(await getTerminalContent(tavroPage)).not.toContain('GOLDEN_STUB_AGENT_SUBMITTED')
})
