import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import type {
  CcSwitchApp,
  CcSwitchRoute
} from '../../../../src/shared/cc-switch/cc-switch-types.ts'
import type { createCodeThemeRuntime } from '../2026-11-28-code-themes-conversations/code-theme-runtime.ts'
import type { PickerTab } from '../2026-11-28-model-picker-repair/picker-electron-runtime.ts'

export function signedPickerControls(
  renderer: Page,
  runtime: Awaited<ReturnType<typeof createCodeThemeRuntime>>,
  tab: PickerTab,
  evidence: string
) {
  const { sessionId } = tab
  const pane = runtime.pane(tab)
  const editor = runtime.editor(tab)
  const dialog = renderer.getByRole('dialog')
  const brandButtons = renderer.locator('[data-model-brand]')
  const modelMenu = dialog.locator('[data-slot="model-picker"]')
  const search = modelMenu.getByRole('combobox', { name: '搜索模型', exact: true })
  const slider = renderer.getByRole('slider', { name: '思考', exact: true })
  const sliderCard = renderer.locator('[data-slot="effort-slider"]')
  const options = (id = sessionId) =>
    runtime.rpc<{ current: Record<string, unknown> }>('agentSession.options', { sessionId: id })
  const openSources = async () => {
    await pane.getByRole('button', { name: /^API/ }).click()
    await expect(dialog.locator('[data-source-client]').first()).toBeVisible()
  }
  const openModels = async () => {
    await pane.getByRole('button', { name: /^模型/ }).click()
    await expect(search).toBeVisible()
    await expect(modelMenu.getByRole('radiogroup')).toHaveCount(1)
  }
  const closeMenu = async () => {
    await renderer.mouse.move(1, 1)
    await expect(renderer.locator('[data-slot="tooltip-content"]')).toHaveCount(0)
    await renderer.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  }
  const clickBrand = async (brand: string) => {
    const control = renderer.locator(`button[aria-label][data-model-brand="${brand}"]`).last()
    await control.click()
    await expect(control).toHaveAttribute('aria-pressed', 'true')
  }
  const sourceButton = (source: { app: CcSwitchApp; name: string }) =>
    renderer
      .locator(`[data-source-client="${source.app}"]`)
      .getByRole('button', { name: new RegExp(`^${source.name}(?:$| )`) })
  const modelRow = (model: { displayName: string }) =>
    modelMenu.getByRole('option').filter({ hasText: model.displayName })
  const snapshot = async (name: string, target = dialog) => {
    await renderer.mouse.move(1, 1)
    await expect(renderer.locator('[data-slot="tooltip-content"]')).toHaveCount(0)
    await target.screenshot({
      path: path.join(evidence, `${name}.png`),
      animations: 'disabled',
      caret: 'hide'
    })
  }
  const assertRoute = async (route: CcSwitchRoute, id = sessionId) => {
    await expect.poll(async () => (await runtime.selection(id)).route).toEqual(route)
    await expect.poll(async () => (await options(id)).current.model).toBe(route.model)
  }
  return {
    editor,
    dialog,
    brandButtons,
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
  }
}
