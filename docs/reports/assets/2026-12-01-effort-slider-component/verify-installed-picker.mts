import assert from 'node:assert/strict'
import { expect } from '@stablyai/playwright-test'
import {
  deepseek,
  deepseekSource,
  desktop,
  sourceRoute,
  verifyPackagedPicker
} from '../2026-11-30-provider-effort-picker/signed-picker-fixture.mts'
import { signedPickerControls } from '../2026-11-30-provider-effort-picker/signed-picker-controls.mts'

const [build, destination] = process.argv.slice(2)
const errors: string[] = []
const checks: string[] = []
const record = { passed: false, viewport: desktop, syntheticState: true, errors, checks }

await verifyPackagedPicker(build, destination, record, async ({ renderer, runtime, history, evidence }) => {
  renderer.on('pageerror', (error) => errors.push(error.message))
  const controls = signedPickerControls(renderer, runtime, history.tab, evidence)
  const slider = controls.modelMenu.getByRole('slider', { name: '思考', exact: true })
  await expect(controls.editor).toBeVisible()
  await controls.openSources()
  await controls.sourceButton(deepseekSource).click()
  await expect(controls.search).toBeVisible()
  await controls.modelMenu.getByRole('button', { name: '刷新模型来源', exact: true }).click()
  await controls.search.fill(deepseek.displayName)
  await controls.modelRow(deepseek).click()
  const route = sourceRoute(deepseekSource, deepseek)
  await controls.assertRoute(route)
  await slider.focus()
  await renderer.keyboard.press('End')
  await controls.assertRoute({ ...route, effort: 'max' })
  await expect(slider).toHaveAttribute('aria-valuetext', 'Max')
  await controls.snapshot('installed-chat-picker')
  checks.push('Signed production app opens the compact model menu and persists the real maximum effort option')
  await controls.closeMenu()

  await renderer.getByRole('button', { name: 'Code 模式', exact: true }).click()
  const frame = renderer.frameLocator('[data-code-mode] iframe')
  await expect(frame.locator('.monaco-workbench')).toBeVisible({ timeout: 60_000 })
  const decline = frame.getByRole('button', { name: /No, I don.t trust/ })
  if (await decline.count()) await decline.click()
  await controls.openModels()
  await expect(slider).toHaveAttribute('aria-valuetext', 'Max')
  await controls.assertRoute({ ...route, effort: 'max' })
  await controls.snapshot('installed-code-picker')
  checks.push('Code opens with the same shared model menu and saved effort value')
  assert.deepEqual(errors, [])
})
