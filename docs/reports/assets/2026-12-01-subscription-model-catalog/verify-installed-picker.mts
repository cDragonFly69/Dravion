import assert from 'node:assert/strict'
import { expect } from '@stablyai/playwright-test'
import { deepseekSource, googleSource, desktop, sourceRoute, verifyPackagedPicker } from './signed-picker-fixture.mts'
import { signedPickerControls } from './signed-picker-controls.mts'

const [build, destination] = process.argv.slice(2)
const errors: string[] = []
const checks: string[] = []
const record = { passed: false, viewport: desktop, syntheticChat: true, officialCatalogIsLive: true, errors, checks }
await verifyPackagedPicker(build, destination, record, async ({ renderer, runtime, history, evidence }) => {
  renderer.on('pageerror', error => errors.push(error.message))
  const controls = signedPickerControls(renderer, runtime, history.tab, evidence)
  await expect(controls.editor).toBeVisible()
  await controls.openSources()
  await controls.sourceButton(deepseekSource).click()
  await expect(controls.dialog).toBeHidden()
  await controls.openModels()
  const model = { id: 'gpt-6-astra', displayName: 'gpt-6-astra' }
  await controls.search.fill(model.id)
  const row = controls.modelMenu.locator('[cmdk-item][data-value="gpt-6-astra"]')
  await expect(row).toBeVisible({ timeout: 25_000 })
  await expect(row).not.toContainText('使用型号 ID')
  await row.click()
  const route = sourceRoute(deepseekSource, model)
  await controls.assertRoute(route)
  await controls.search.clear()
  await expect(row).toBeVisible({ timeout: 25_000 })
  await controls.snapshot('installed-chat-picker')
  checks.push('Packaged IPC loads the live official OpenAI catalog and binds gpt-6-astra to a gateway whose /models endpoint returns 404.')
  await controls.closeMenu()
  await controls.openSources()
  await controls.sourceButton(googleSource).click()
  await controls.assertRoute(sourceRoute(googleSource, model))
  await controls.openModels()
  await controls.clickBrand('anthropic')
  await expect(controls.modelMenu.getByRole('option').first()).toBeVisible({ timeout: 25_000 })
  await controls.assertRoute(sourceRoute(googleSource, model))
  await controls.snapshot('installed-claude-directory')
  await controls.closeMenu()
  checks.push('Switching gateways preserves the model; browsing the live Claude directory does not change the route.')
  await renderer.getByRole('button', { name: 'Code 模式', exact: true }).click()
  const frame = renderer.frameLocator('[data-code-mode] iframe')
  await expect(frame.locator('.monaco-workbench')).toBeVisible({ timeout: 60_000 })
  const decline = frame.getByRole('button', { name: /No, I don.t trust/ })
  if (await decline.count()) await decline.click()
  await controls.openModels()
  await controls.assertRoute(sourceRoute(googleSource, model))
  await expect(controls.modelMenu.getByRole('option').first()).toBeVisible({ timeout: 25_000 })
  await controls.snapshot('installed-code-picker')
  checks.push('Code shows the same official catalog with the saved gateway and model.')
  assert.deepEqual(errors, [])
})
