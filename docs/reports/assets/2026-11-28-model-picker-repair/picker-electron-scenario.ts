import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { expect, type Page } from '@stablyai/playwright-test'
import type { CcSwitchApp, CcSwitchRoute } from '../../../../src/shared/cc-switch/cc-switch-types'
import {
  PICKER_FIXTURE_COUNTS,
  PICKER_FIXTURE_MODELS,
  PICKER_FIXTURE_SOURCES,
  type createPickerElectronFixture
} from './picker-electron-fixture'
import {
  createPickerNativeHistory,
  createPickerRuntime,
  ORIGINAL_DRAFT,
  type PickerTab
} from './picker-electron-runtime'

const NEW_CHAT_NOTICE = '此选择将在当前项目中新建会话，原会话和草稿会保留。'

export async function verifyPickerScenario(
  page: Page,
  temporary: string,
  evidence: string,
  fixture: ReturnType<typeof createPickerElectronFixture>,
  record: Record<string, unknown>,
  checks: string[]
) {
  const runtime = await createPickerRuntime(page, temporary, evidence)
  const { tabs, editor, openModels, selection, shot, assertEmptyRoute } = runtime
  const source = await createPickerNativeHistory(runtime)
  record.source = {
    sessionId: source.sessionId,
    tabId: source.tab.id,
    history: source.originalHistory,
    draft: ORIGINAL_DRAFT
  }
  checks.push(
    'Native Codex history came from the repository scripted CLI; the source is locked to native configuration.'
  )
  const startFromMenu = async (agent: CcSwitchApp) => {
    await source.assertPreserved()
    const before = await tabs()
    await openModels(source.tab)
    const dialog = page.getByRole('dialog')
    if (agent === 'claude') {
      await dialog.getByRole('button', { name: 'Claude Code', exact: true }).click()
    }
    const providers = await page.evaluate((app) => {
      if (!window.api.ccSwitch) {
        throw new Error('Production CC Switch API is unavailable')
      }
      return window.api.ccSwitch.list(app)
    }, agent)
    assert.equal(providers.length, PICKER_FIXTURE_COUNTS[agent])
    const suppliers = dialog.getByRole('group', { name: 'API 供应商', exact: true })
    await expect(suppliers.getByRole('button')).toHaveCount(PICKER_FIXTURE_COUNTS[agent] + 1)
    for (const provider of providers) {
      await expect(suppliers.getByRole('button', { name: provider.name, exact: true })).toHaveCount(
        1
      )
    }
    if (agent === 'claude') {
      await expect(
        dialog.getByRole('button', { name: 'Claude Code', exact: true })
      ).toHaveAttribute('aria-pressed', 'true')
      await expect(
        suppliers.getByRole('button', { name: PICKER_FIXTURE_SOURCES.codex, exact: true })
      ).toHaveCount(0)
    }
    const provider = providers.find((item) => item.name === PICKER_FIXTURE_SOURCES[agent])
    assert.ok(provider)
    assert.equal(provider.unavailableReason, undefined)
    assert.equal(provider.cliUnavailableReason, undefined)
    await suppliers.getByRole('button', { name: provider.name, exact: true }).click()
    await expect(dialog.getByText(NEW_CHAT_NOTICE, { exact: true })).toBeVisible()
    const model = PICKER_FIXTURE_MODELS[agent]
    const choice = dialog.locator(`[role="option"][data-value="${model}"]`)
    await expect(choice).not.toHaveAttribute('aria-disabled', 'true')
    await choice.click()
    const confirm = dialog.getByRole('button', { name: `在新会话中使用 ${model}`, exact: true })
    await expect(confirm).toBeVisible()
    assert.deepEqual(
      (await tabs()).map((tab) => tab.sessionId).sort(),
      before.map((tab) => tab.sessionId).sort()
    )
    assert.equal((await selection(source.sessionId)).route, null)
    await expect(editor(source.tab)).toHaveText(ORIGINAL_DRAFT)
    await shot(`${agent}-new-chat-confirmation`)
    await confirm.click()
    const previousIds = new Set(before.map((tab) => tab.sessionId))
    let fresh: PickerTab | undefined
    await expect
      .poll(async () => {
        const additions = (await tabs()).filter((tab) => !previousIds.has(tab.sessionId))
        assert.ok(additions.length <= 1, 'One confirmation must not create duplicate chats')
        fresh = additions[0]
        return additions.length
      })
      .toBe(1)
    assert.ok(fresh)
    assert.equal(fresh.agent, agent)
    const route = { app: agent, providerId: provider.id, model }
    const firstObserved = await assertEmptyRoute(fresh, route)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    record[`${agent}NewChat`] = { sessionId: fresh.sessionId, tabId: fresh.id, firstObserved }
    await shot(`${agent}-empty-new-chat`)
    checks.push(
      `${agent}: confirmation is explicit; the first observed route/model are correct and the new session has never started.`
    )
    return { tab: fresh, route }
  }

  const codex = await startFromMenu('codex')
  const efforts: { effort: string; route: CcSwitchRoute; reloaded: boolean }[] = []
  for (const [effort, key, position, label] of [
    ['low', 'ArrowRight', '1', 'Low'],
    ['high', 'End', '2', 'High'],
    ['default', 'Home', '0', '默认']
  ] as const) {
    await openModels(codex.tab)
    await page.getByRole('dialog').getByRole('button', { name: '思考等级', exact: true }).click()
    const slider = page.getByRole('slider', { name: '思考等级', exact: true })
    await expect(slider).toBeEnabled()
    await slider.focus()
    await slider.press(key)
    const expectedRoute = { ...codex.route, ...(effort === 'default' ? {} : { effort }) }
    await expect
      .poll(async () => (await selection(codex.tab.sessionId)).route)
      .toEqual(expectedRoute)
    await expect(slider).toHaveAttribute('aria-valuenow', position)
    await expect(slider).toHaveAttribute('aria-valuetext', label)
    await shot(`reasoning-${effort}`)
    await page.reload()
    await expect(editor(codex.tab)).toBeVisible()
    assert.deepEqual((await selection(codex.tab.sessionId)).route, expectedRoute)
    await openModels(codex.tab)
    await page.getByRole('dialog').getByRole('button', { name: '思考等级', exact: true }).click()
    const reloaded = page.getByRole('slider', { name: '思考等级', exact: true })
    await expect(reloaded).toHaveAttribute('aria-valuenow', position)
    await expect(reloaded).toHaveAttribute('aria-valuetext', label)
    await page.keyboard.press('Escape')
    efforts.push({ effort, route: expectedRoute, reloaded: true })
  }
  record.reasoning = efforts
  checks.push(
    'The direct reasoning slider saves low, high and default; each survives renderer reload without a message.'
  )
  await assertEmptyRoute(codex.tab, codex.route)
  const claude = await startFromMenu('claude')
  checks.push(
    'The Claude button in a Codex picker shows all 18 Claude sources and opens an empty Claude chat.'
  )
  await source.assertPreserved()
  await shot('original-history-and-draft-preserved')
  assert.deepEqual(readFileSync(fixture.databasePath), fixture.originalDatabase)
  record.newSessionIds = [codex.tab.sessionId, claude.tab.sessionId]
  record.databaseByteIdentical = true
  checks.push(
    'The original history, native route and unsent draft remain intact; the synthetic CCS database is byte-identical.'
  )
  return { sourceSessionId: source.sessionId }
}
