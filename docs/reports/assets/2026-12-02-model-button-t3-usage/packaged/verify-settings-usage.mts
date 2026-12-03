import assert from 'node:assert/strict'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { writeOpenCodeUsageDatabase } from '../../../../../src/main/opencode-usage/opencode-usage-sqlite-fixture.ts'

export function seedUsageLedger(isolatedHome: string, temporary: string) {
  const database = path.join(isolatedHome, '.local/share/opencode/opencode.db')
  const directory = path.join(temporary, 'picker-fixture-project')
  const projectModel = (modelID: string) => JSON.stringify({ providerID: 'openai', modelID })
  const rows = [
    { daysAgo: 4, model: 'gpt-5.4', cost: 2, input: 10000, output: 2000, cache: 3000 },
    { daysAgo: 3, model: 'gpt-5.4', cost: 3.25, input: 20000, output: 3000, cache: 4000 },
    { daysAgo: 2, model: 'gpt-5.5', cost: 5.5, input: 40000, output: 5000, cache: 5000 },
    { daysAgo: 1, model: 'gpt-5.5', cost: 1.75, input: 15000, output: 2500, cache: 2500 }
  ]
  writeOpenCodeUsageDatabase(database, {
    generation: 'v2-only',
    worktree: directory,
    v2Sessions: rows.map((row, index) => {
      const at = new Date()
      at.setDate(at.getDate() - row.daysAgo)
      at.setHours(12, 0, 0, 0)
      return {
        id: 'synthetic-usage-' + index,
        title: 'Packaged usage fixture ' + (index + 1),
        directory,
        model: projectModel(row.model),
        cost: row.cost,
        tokensInput: row.input,
        tokensOutput: row.output,
        tokensCacheRead: row.cache,
        timeCreated: at.getTime(),
        timeUpdated: at.getTime() + 1000
      }
    })
  })
  return { database, rows, cost: 12.5, tokens: 112000 }
}

export async function verifySettingsUsage(page: Page, evidence: string, ledger: ReturnType<typeof seedUsageLedger>) {
  await page.locator('[data-app-rail-item="account"]').click()
  await page.getByRole('menuitem', { name: /^设置/ }).click()
  await page.getByRole('button', { name: /统计和使用情况/ }).first().click()
  const pane = page.getByTestId('usage-overview-pane')
  await expect(pane).toBeVisible()
  await pane.getByRole('button', { name: '启用 OpenCode', exact: true }).click()
  await pane.locator('button[aria-haspopup="menu"]').nth(1).click()
  await page.getByRole('menuitemradio', { name: '所有本地用量', exact: true }).click()
  const body = pane.locator('[data-slot="t3-usage-overview"]')
  await expect(body).toBeVisible({ timeout: 35000 })
  const total = body.locator('section').first().locator('p').first()
  await expect(total).toContainText('12.50')
  const snapshot = await page.evaluate(() => window.api.openCodeUsage.getSnapshot({ scope: 'all', range: '30d' }))
  assert.equal(snapshot.summary.estimatedCostUsd, ledger.cost)
  assert.equal(snapshot.summary.totalTokens, ledger.tokens)
  assert.equal(snapshot.summary.sessions, ledger.rows.length)
  assert.deepEqual(snapshot.daily.map(row => row.estimatedCostUsd), ledger.rows.map(row => row.cost))
  const chart = body.locator('svg[preserveAspectRatio="none"]')
  await expect(chart).toBeVisible()
  assert.ok(await chart.locator('path[fill="none"]').count() > 0)
  const overviewHeading = pane.getByRole('heading', { name: '使用概述', exact: true })
  await overviewHeading.scrollIntoViewIfNeeded()
  await page.screenshot({ path: path.join(evidence, 'settings-cost.png'), caret: 'hide' })
  const costAndChart = body.locator('section').first()
  await costAndChart.scrollIntoViewIfNeeded()
  await costAndChart.screenshot({ path: path.join(evidence, 'usage-cost.png'), animations: 'disabled' })
  const breakdown = body.locator('section').last()
  await expect(breakdown.locator('tbody tr')).toHaveCount(2)
  await breakdown.scrollIntoViewIfNeeded()
  await breakdown.screenshot({ path: path.join(evidence, 'usage-models.png'), animations: 'disabled' })
  const groups = body.locator('[data-slot="toggle-group"]')
  await groups.nth(0).locator('[data-slot="toggle-group-item"]').nth(1).click()
  await expect(total).toContainText(/112(?:K|,?000)|11\.2万/)
  const tokenText = await total.innerText()
  await groups.nth(1).locator('[data-slot="toggle-group-item"]').nth(1).click()
  const days = body.getByRole('region').locator('tbody tr')
  await expect(days).toHaveCount(ledger.rows.length)
  await expect(days.locator('td:last-child')).toHaveText(['20K', '50K', '27K', '15K'])
  await breakdown.scrollIntoViewIfNeeded()
  await breakdown.screenshot({ path: path.join(evidence, 'usage-tokens-days.png'), animations: 'disabled' })
  await page.screenshot({ path: path.join(evidence, 'settings-days.png'), caret: 'hide' })
  return {
    source: 'Four synthetic OpenCode v2 SQLite session records in the disposable home. The packaged usage service scanned them after enabling OpenCode in Settings.',
    cost: snapshot.summary.estimatedCostUsd,
    tokens: snapshot.summary.totalTokens,
    tokenLabel: tokenText,
    sessions: snapshot.summary.sessions,
    daily: snapshot.daily.map(({day, totalTokens, estimatedCostUsd}) => ({day, totalTokens, estimatedCostUsd})),
    models: snapshot.modelBreakdown.map(({key, estimatedCostUsd}) => ({key, estimatedCostUsd})),
    displayedDays: await days.count()
  }
}
