import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import type { AgentSessionOptionsResult } from '../../../../../src/shared/agent-session/options/protocol/agent-session-options-result.ts'
import type { createCodeThemeRuntime } from '../../2026-11-28-code-themes-conversations/code-theme-runtime.ts'
import type { signedPickerControls } from '../../2026-12-01-model-picker-fidelity/signed-picker-controls.mts'

export const fullModelEfforts = ['minimal', 'low', 'medium', 'high', 'max']

export function declareModelStatus(temporary: string, model: { id: string; displayName: string }) {
  const cli = path.join(temporary, 'codex-scripted-cli.mjs')
  const source = readFileSync(cli, 'utf8')
  const anchor = 'supportedReasoningEfforts: []\n          }'
  assert.equal(source.split(anchor).length, 2, 'Expected the scripted model/list fixture row')
  const serviceTiers = [{ id: 'fast', name: 'Fast' }]
  const second = {
    model: model.id,
    displayName: model.displayName,
    supportedReasoningEfforts: fullModelEfforts.map((reasoningEffort) => ({ reasoningEffort })),
    serviceTiers
  }
  const rows = `supportedReasoningEfforts: [], serviceTiers: ${JSON.stringify(serviceTiers)}}, ${JSON.stringify(second)}`
  writeFileSync(cli, source.replace(anchor, rows))
}

export async function captureModelStatus(
  page: Page,
  trigger: Locator,
  controls: ReturnType<typeof signedPickerControls>,
  runtime: Awaited<ReturnType<typeof createCodeThemeRuntime>>,
  sessionId: string,
  modelId: string,
  evidence: string,
  record: Record<string, unknown>
) {
  const options = () => runtime.rpc<AgentSessionOptionsResult>('agentSession.options', { sessionId })
  await trigger.click()
  await expect(controls.search).toBeVisible()
  const available = await options()
  record.declaredModel = available.models.find((model) => model.id === modelId)
  await expect(controls.slider).toBeVisible()
  await controls.slider.press('End')
  await expect.poll(async () => (await runtime.selection(sessionId)).route?.effort).toBe('max')
  await expect(controls.slider).toHaveAttribute('aria-valuetext', 'Max')
  const fast = controls.modelMenu.getByRole('button', { name: /^(快速|Fast)$/i })
  await expect(fast).toBeEnabled()
  await expect(fast).toHaveAttribute('aria-pressed', 'false')
  await fast.click()
  await expect(fast).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(async () => (await options()).current.serviceTier).toBe('fast')
  await controls.snapshot('menu-max-fast', controls.modelMenu)
  await controls.closeMenu()
  const meter = trigger.locator('[data-model-trigger-meter] > span')
  await expect(meter).toHaveCount(5)
  const barOpacities = await meter.evaluateAll((bars) => bars.map((bar) => getComputedStyle(bar).opacity))
  assert.deepEqual(barOpacities, ['1', '1', '1', '1', '1'])
  await expect(trigger.locator('[data-model-trigger-fast="on"]')).toBeVisible()
  await expect(trigger.locator('[data-model-trigger-detail]')).toContainText('Max')
  const box = await trigger.boundingBox()
  assert.equal(box?.width, 214)
  assert.equal(box.height, 36)
  await controls.snapshot('chat-max-fast-button', trigger)
  await page.screenshot({ path: path.join(evidence, 'chat-max-fast.png'), caret: 'hide' })
  const current = (await options()).current
  record.selected = {
    model: current.model,
    route: (await runtime.selection(sessionId)).route,
    serviceTier: current.serviceTier,
    label: await trigger.innerText(),
    barOpacities,
    fastIndicator: await trigger.locator('[data-model-trigger-fast]').getAttribute('data-model-trigger-fast'),
    box
  }
}
