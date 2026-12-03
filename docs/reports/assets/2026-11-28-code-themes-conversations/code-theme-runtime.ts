import { expect, type Page } from '@stablyai/playwright-test'
import { structuredAgentSessionTabId } from '../../../../src/shared/agent-session/view/structured-agent-session-projection'
import {
  createPickerRuntime,
  type PickerTab
} from '../2026-11-28-model-picker-repair/picker-electron-runtime'

export async function createCodeThemeRuntime(page: Page, temporary: string, evidence: string) {
  const runtime = await createPickerRuntime(page, temporary, evidence)
  // The RPC's canonical host address differs from the renderer's legacy surface tab id.
  const tabs = async () =>
    (await runtime.tabs()).map((tab) => ({
      ...tab,
      id: tab.id.startsWith('agent-session:') ? structuredAgentSessionTabId(tab.sessionId) : tab.id
    }))
  const pane = (tab: PickerTab) =>
    page.locator(`[data-structured-agent-session-overlay-tab-id="${tab.id}"]`)
  const editor = (tab: PickerTab) => pane(tab).locator('[data-native-chat-prompt-editor="true"]')
  const activate = async (tab: PickerTab) => {
    await page.locator(`[data-tab-id="${tab.id}"]`).click()
    await expect(editor(tab)).toBeVisible()
  }
  return { ...runtime, tabs, pane, editor, activate }
}
