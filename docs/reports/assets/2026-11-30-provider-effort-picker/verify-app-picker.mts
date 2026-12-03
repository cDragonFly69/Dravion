import assert from 'node:assert/strict'
import { expect } from '@stablyai/playwright-test'
import type { CcSwitchRoute } from '../../../../src/shared/cc-switch/cc-switch-types.ts'
import { captureConversationIdentity } from '../2026-11-28-code-themes-conversations/code-theme-conversations.ts'
import {
  messageHistory,
  ORIGINAL_DRAFT
} from '../2026-11-28-model-picker-repair/picker-electron-runtime.ts'
import {
  claude,
  claudeSource,
  deepseek,
  deepseekSource,
  desktop,
  gemini,
  glm,
  glmSource,
  googleSource,
  gpt,
  narrow,
  remoteOnly,
  sourceRoute,
  verifyPackagedPicker
} from './signed-picker-fixture.mts'
import { signedPickerControls } from './signed-picker-controls.mts'

const [build, destination] = process.argv.slice(2)
const checks: string[] = []
const record: Record<string, unknown> = {
  passed: false,
  desktop,
  narrow,
  checks,
  syntheticState: true
}

await verifyPackagedPicker(
  build,
  destination,
  record,
  async ({ renderer, runtime, history, evidence }) => {
    const { sessionId, tab } = history
    const {
      editor,
      dialog,
      modelMenu,
      search,
      slider,
      sliderCard,
      openSources,
      openModels,
      closeMenu,
      clickBrand,
      sourceButton,
      modelRow,
      snapshot,
      assertRoute
    } = signedPickerControls(renderer, runtime, tab, evidence)
    await expect(editor).toBeVisible()
    const identity = await captureConversationIdentity(runtime, tab)
    await openModels()
    for (const brand of ['deepseek', 'zhipu']) {
      const icon = modelMenu.locator(`button[data-model-brand="${brand}"] > span`)
      await expect(icon).toHaveCount(1)
      await expect(icon).not.toHaveCSS('mask-image', 'none')
    }
    checks.push('DeepSeek and GLM SVG masks are accepted by Chromium and render their brand shapes')
    const fast = modelMenu.getByRole('button', { name: '快速', exact: true })
    const lightning = fast.locator('svg')
    const getFill = () => lightning.evaluate((icon) => getComputedStyle(icon).fill)
    await expect(fast).toBeEnabled()
    await expect(fast).toHaveAttribute('aria-pressed', 'false')
    assert.equal(await getFill(), 'none')
    await fast.click()
    await expect(fast).toHaveAttribute('aria-pressed', 'true')
    assert.notEqual(await getFill(), 'none')
    const enabledFill = await getFill()
    await fast.click()
    await expect(fast).toHaveAttribute('aria-pressed', 'false')
    assert.equal(await getFill(), 'none')
    record.fastFill = ['none', enabledFill, 'none']
    checks.push(
      'Fast: two pointer clicks toggle both aria-pressed and the lightning SVG computed fill'
    )
    await closeMenu()

    await openSources()
    const observedSourceClients = await dialog.locator('[data-source-client]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-source-client')))
    assert.deepEqual(observedSourceClients, ['codex', 'claude'])
    await snapshot('sources-light')
    const originalRoute = (await runtime.selection(sessionId)).route
    await sourceButton(googleSource).click()
    await expect(search).toBeVisible()
    await search.fill(gemini.displayName)
    await expect(modelRow(gemini)).toBeVisible()
    await expect(modelRow(gpt)).toHaveCount(0)
    assert.deepEqual(
      (await runtime.selection(sessionId)).route,
      originalRoute,
      'Browsing a source must wait for an exact model'
    )
    await modelRow(gemini).click()
    const geminiRoute = sourceRoute(googleSource, gemini)
    await assertRoute(geminiRoute)
    await expect(modelRow(gemini)).toHaveAttribute('aria-current', 'true')
    checks.push(
      'Sources: Codex and Claude source groups are visible; selecting a Google source opens its Gemini model before route save'
    )
    checks.push(
      'Models: selecting Gemini persists app, model and provider ID'
    )

    const list = modelMenu.locator('[cmdk-list]')
    const originalCard = await sliderCard.boundingBox()
    const listBox = await list.boundingBox()
    assert.ok(originalCard && listBox)
    await renderer.mouse.move(listBox.x + listBox.width / 2, listBox.y + listBox.height / 2)
    await renderer.mouse.wheel(0, 520)
    await expect.poll(() => list.evaluate((element) => element.scrollTop)).toBeGreaterThan(0)
    assert.deepEqual(
      await sliderCard.boundingBox(),
      originalCard,
      'Thinking must stay fixed when model rows scroll'
    )
    const point = async (level: string) => {
      const stop = sliderCard.locator(`[data-effort-level="${level}"]`)
      await expect(stop).toBeVisible()
      const box = await stop.boundingBox()
      assert.ok(box)
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    }
    const drag = async (
      from: string,
      to: string,
      label: string,
      before: CcSwitchRoute,
      after: CcSwitchRoute
    ) => {
      const start = await point(from)
      const end = await point(to)
      await renderer.mouse.move(start.x, start.y)
      await renderer.mouse.down()
      try {
        await renderer.mouse.move(end.x, end.y, { steps: 12 })
        await expect(slider).toHaveAttribute('aria-valuetext', label)
        assert.deepEqual(
          (await runtime.selection(sessionId)).route,
          before,
          'Dragging must preview before release'
        )
      } finally {
        await renderer.mouse.up()
      }
      await assertRoute(after)
      await expect(slider).toHaveAttribute('aria-valuetext', label)
    }
    const high = { ...geminiRoute, effort: 'high' }
    await drag('default', 'high', 'High', geminiRoute, high)
    await closeMenu()
    await openModels()
    await expect(slider).toHaveAttribute('aria-valuetext', 'High')
    await snapshot('slider-light')
    await closeMenu()
    await renderer.setViewportSize(narrow)
    await openModels()
    const narrowDialog = await dialog.boundingBox()
    assert.ok(
      narrowDialog &&
        narrowDialog.x >= 0 &&
        narrowDialog.y >= 0 &&
        narrowDialog.x + narrowDialog.width <= narrow.width &&
        narrowDialog.y + narrowDialog.height <= narrow.height
    )
    record.narrowDialog = narrowDialog
    await expect(slider).toHaveAttribute('aria-valuetext', 'High')
    await snapshot('slider-narrow')
    await closeMenu()
    await renderer.setViewportSize(desktop)
    checks.push(
      'Thinking stays fixed while scrolling, previews during a mouse drag, saves on release and reopens at the saved level in both viewport widths'
    )

    await renderer.getByRole('button', { name: 'Code 模式', exact: true }).click()
    const frame = renderer.frameLocator('[data-code-mode] iframe')
    await expect(frame.locator('.monaco-workbench')).toBeVisible({ timeout: 60_000 })
    const decline = frame.getByRole('button', { name: /No, I don.t trust/ })
    if (await decline.count()) {
      await decline.click()
    }
    record.codeIdentity = await identity.assertSame(true)
    await assertRoute(high)
    await openModels()
    await expect(slider).toHaveAttribute('aria-valuetext', 'High')
    const max = { ...geminiRoute, effort: 'max' }
    await drag('high', 'max', 'Max', high, max)
    await snapshot('code-slider-light')
    await closeMenu()
    await expect(editor).toHaveText(ORIGINAL_DRAFT)
    assert.deepEqual(messageHistory(await runtime.history(sessionId)), history.originalHistory)
    checks.push(
      'Code shares the retained composer, route, Thinking state, draft and prior chat history'
    )

    await openModels()
    await clickBrand('deepseek')
    await modelMenu.getByRole('button', { name: '选择该厂商的来源' }).click()
    await sourceButton(deepseekSource).click()
    await modelMenu.getByRole('button', { name: '刷新模型来源', exact: true }).click()
    await search.fill(remoteOnly.displayName)
    const remoteModelRow = modelRow(remoteOnly).filter({ hasText: remoteOnly.id })
    await expect(remoteModelRow).toBeVisible()
    await remoteModelRow.click()
    await assertRoute(sourceRoute(deepseekSource, remoteOnly))
    checks.push('DeepSeek from the model menu finds an alternate source and saves an ID delivered exclusively by its HTTP model catalog')
    await closeMenu()

    await openSources()
    await sourceButton(glmSource).click()
    await expect(search).toBeVisible()
    await search.fill(glm.displayName)
    await modelRow(glm).click()
    const glmRoute = sourceRoute(glmSource, glm)
    await assertRoute(glmRoute)
    await expect(sliderCard).toBeVisible()
    await expect(slider).toHaveAttribute('aria-disabled', 'true')
    await expect(sliderCard.locator('[data-effort-level]')).toHaveCount(0)
    const disabledTrack = await sliderCard.locator('[data-slot="slider-track"]').boundingBox()
    assert.ok(disabledTrack)
    await renderer.mouse.click(
      disabledTrack.x + disabledTrack.width / 2,
      disabledTrack.y + disabledTrack.height / 2
    )
    assert.deepEqual((await runtime.selection(sessionId)).route, glmRoute)
    await snapshot('slider-disabled-light')
    await closeMenu()
    checks.push(
      'A model declaring zero effort levels keeps the Thinking card visible, disabled and unwritable'
    )

    await openSources()
    await expect(sourceButton(claudeSource)).toBeVisible()
    await sourceButton(claudeSource).click()
    await search.fill(claude.displayName)
    await expect(modelRow(claude)).toBeVisible()
    await expect(modelRow(deepseek)).toHaveCount(0)
    await modelRow(claude).click()
    const knownTabIds = new Set((await runtime.tabs()).map((entry) => entry.sessionId))
    await dialog.getByRole('button', { name: /在新会话中使用/ }).click()
    await expect
      .poll(
        async () =>
          (await runtime.tabs()).filter((entry) => !knownTabIds.has(entry.sessionId)).length
      )
      .toBe(1)
    const claudeTab = (await runtime.tabs()).find((entry) => !knownTabIds.has(entry.sessionId))
    assert.ok(claudeTab)
    const claudeRoute = sourceRoute(claudeSource, claude)
    await assertRoute(claudeRoute, claudeTab.sessionId)
    await assertRoute(glmRoute)
    assert.deepEqual(messageHistory(await runtime.history(claudeTab.sessionId)), [])
    record.routes = { codexGemini: max, codexGlm: glmRoute, claude: claudeRoute }
    checks.push(
      'Claude crosses source clients through the explicit new-chat confirmation and preserves the original Codex route'
    )
    await identity.dispose()
  }
)
