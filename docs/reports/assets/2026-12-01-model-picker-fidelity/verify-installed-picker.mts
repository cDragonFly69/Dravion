import assert from 'node:assert/strict'
import { expect } from '@stablyai/playwright-test'
import { deepseek, deepseekSource, desktop, remoteOnly, sourceRoute, verifyPackagedPicker } from './signed-picker-fixture.mts'
import { signedPickerControls } from './signed-picker-controls.mts'

const [build, destination] = process.argv.slice(2)
const errors: string[] = []
const checks: string[] = []
const record = { passed: false, viewport: desktop, syntheticState: true, errors, checks }

await verifyPackagedPicker(build, destination, record, async ({ renderer, runtime, history, evidence }) => {
  renderer.on('pageerror', error => errors.push(error.message))
  const controls = signedPickerControls(renderer, runtime, history.tab, evidence)
  const slider = renderer.getByRole('slider', { name: '思考', exact: true })
  await expect(controls.editor).toBeVisible()
  await controls.openSources()
  await controls.sourceButton(deepseekSource).click()
  await expect(controls.search).toBeVisible()
  await controls.search.fill(remoteOnly.displayName)
  await expect(controls.modelRow(remoteOnly)).toBeVisible()
  checks.push('Opening the source calls the real IPC and HTTP /models parser automatically; an API-only row appears without refresh')
  await controls.search.fill(deepseek.displayName)
  await controls.modelRow(deepseek).click()
  const route = sourceRoute(deepseekSource, deepseek)
  await controls.assertRoute(route)
  await controls.search.fill('')
  await controls.modelMenu.getByRole('button', { name: '关于思考等级', exact: true }).click()
  await expect(slider).toBeVisible()
  await slider.press('End')
  await controls.assertRoute({ ...route, effort: 'max' })
  await expect(slider).toHaveAttribute('aria-valuetext', 'Max')
  await controls.snapshot('installed-chat-effort', renderer.getByRole('dialog').filter({ has: slider }))
  await renderer.keyboard.press('Escape')
  await expect(slider).toHaveCount(0)
  await controls.snapshot('installed-chat-picker')
  checks.push('Chat persists the source, model and maximum actual effort through the shared production controls')
  await controls.closeMenu()

  await renderer.getByRole('button', { name: 'Code 模式', exact: true }).click()
  const frame = renderer.frameLocator('[data-code-mode] iframe')
  await expect(frame.locator('.monaco-workbench')).toBeVisible({ timeout: 60_000 })
  const decline = frame.getByRole('button', { name: /No, I don.t trust/ })
  if (await decline.count()) await decline.click()
  await controls.openModels()
  await controls.assertRoute({ ...route, effort: 'max' })
  await controls.snapshot('installed-code-picker')
  await controls.modelMenu.getByRole('button', { name: '关于思考等级', exact: true }).click()
  await expect(slider).toHaveAttribute('aria-valuetext', 'Max')
  await controls.snapshot('installed-code-effort', renderer.getByRole('dialog').filter({ has: slider }))
  checks.push('Code opens the same menu and slider with the saved model/source/effort')
  assert.deepEqual(errors, [])
})
