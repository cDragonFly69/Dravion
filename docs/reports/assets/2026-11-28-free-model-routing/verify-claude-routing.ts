import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { messageHistory } from '../2026-11-28-model-picker-repair/picker-electron-runtime'
import type { createCodeThemeRuntime } from '../2026-11-28-code-themes-conversations/code-theme-runtime'

type Runtime = Awaited<ReturnType<typeof createCodeThemeRuntime>>
export async function verifyClaudeRouting(
  page: Page,
  runtime: Runtime,
  claude: Awaited<ReturnType<Runtime['tabs']>>[number],
  reports: string,
  homes: Record<string, string>,
  record: { checks: string[]; [key: string]: unknown },
  closeMenu: () => Promise<void>
) {
  await closeMenu()
  await runtime.activate(claude)
  await runtime.pane(claude).getByRole('button', { name: /^模型/ }).click()
  await page.getByRole('button', { name: 'Fixture Claude API 01', exact: true }).click()
  await page.getByRole('combobox').fill('gpt-cross-model')
  await page.getByRole('option', { name: /使用模型 ID/ }).click()
  assert.equal((await runtime.selection(claude.sessionId)).route?.model, 'gpt-cross-model')
  record.checks.push('Claude picker accepts a model ID outside the provider catalog')
  let claudeMessages = 0
  const sendClaude = async (expectedModel: string, expectedHome?: string) => {
    await closeMenu()
    await runtime.editor(claude).fill(`Claude message ${++claudeMessages}: ${expectedModel}`)
    await runtime.pane(claude).getByRole('button', { name: '发送', exact: true }).click()
    try {
      await expect
        .poll(
          async () =>
            messageHistory(await runtime.history(claude.sessionId)).filter(
              (item) => item.body.kind === 'message' && item.body.role === 'assistant'
            ).length,
          { timeout: 15000 }
        )
        .toBe(claudeMessages)
    } catch (error) {
      record.claudeFailureHistory = await runtime.history(claude.sessionId)
      throw error
    }
    await expect.poll(async () => (await runtime.selection(claude.sessionId)).canChange).toBe(true)
    assert.equal(messageHistory(await runtime.history(claude.sessionId)).length, claudeMessages * 2)
    const all = readdirSync(reports)
      .filter((file) => file.startsWith('claude-') && file.endsWith('.json'))
      .map((file) => JSON.parse(readFileSync(path.join(reports, file), 'utf8')))
      .filter((entry) => entry.sessionId === claude.sessionId)
    record.claudeReports = all
    const actual = all.find((entry) => entry.turns?.some((turn) => turn.model === expectedModel))
    assert.ok(actual, 'Claude must launch with literal model')
    if (expectedHome) {
      assert.equal(actual.home, expectedHome)
      assert.equal(actual.apiCredential, false)
      assert.equal(actual.historyPresent, true)
      assert.ok(actual.turns[0].historyBytes > 0)
    } else {
      assert.equal(actual.apiCredential, true)
    }
  }
  await sendClaude('gpt-cross-model')
  for (const [id, model] of [
    ['alpha', 'vendor/claude-account-a'],
    ['beta', 'vendor/claude-account-b'],
    ['alpha', 'vendor/claude-return-a']
  ]) {
    await runtime.pane(claude).getByRole('button', { name: /^模型/ }).click()
    await page.getByRole('button', { name: new RegExp(`claude-${id}@example.test`) }).click()
    await expect
      .poll(async () => (await runtime.selection(claude.sessionId)).route?.providerId)
      .toBe(`account:${id}`)
    await page.getByRole('combobox').fill(model)
    await page.getByRole('option', { name: /使用模型 ID/ }).click()
    await sendClaude(model, homes[id])
  }
  await runtime.pane(claude).getByRole('button', { name: /^模型/ }).click()
  await runtime.shot('claude-subscription-selected')
  record.checks.push(
    'Claude API to subscription A/B/A pins the selected home, preserves shared transcript and exact model, and removes API auth'
  )
}
