import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect } from '@stablyai/playwright-test'
import { desktop, verifyPackagedPicker } from './signed-picker-fixture.mts'
import { signedPickerControls } from './signed-picker-controls.mts'

const [build, destination] = process.argv.slice(2)
const brands = ['openai', 'anthropic', 'xai', 'google', 'deepseek', 'zhipu', 'kimi', 'minimax', 'qwen']
const record: Record<string, unknown> = { passed: false, viewport: desktop, syntheticChat: true, offline: true, checks: [] }
await verifyPackagedPicker(build, destination, record, async (initial) => {
  let context = initial
  const fingerprints: Record<string, string> = {}
  const counts: Record<string, number> = {}
  const file = (brand: string) => join(context.profile, 'official-model-catalogs', `${brand}.json`)
  const hash = (brand: string) => createHash('sha256').update(readFileSync(file(brand))).digest('hex')
  for (const brand of brands) {
    const saved = JSON.parse(readFileSync(file(brand), 'utf8'))
    assert.ok(saved.models.length > 0)
    assert.equal(saved.documents.length, 0)
    assert.ok(saved.models.every((model: {catalogSource: {kind: string, fetchedAt: number}}) => model.catalogSource.kind === 'official-public' && model.catalogSource.fetchedAt > 0))
    fingerprints[brand] = hash(brand)
    counts[brand] = saved.models.length
  }
  record.counts = counts
  // Give the stored revision a distinct visible label to prove that restart restores disk, not the bundle.
  const saved = JSON.parse(readFileSync(file('openai'), 'utf8'))
  const firstId = saved.models[0].id
  saved.models[0].label = `${saved.models[0].label} · 已保存目录`
  writeFileSync(file('openai'), JSON.stringify(saved))
  fingerprints.openai = hash('openai')
  context = await context.restart()
  const inspect = async (phase: string) => {
    const { renderer, runtime, history, evidence } = context
    const controls = signedPickerControls(renderer, runtime, history.tab, evidence)
    await renderer.evaluate(() => {
      const states: string[] = []
      Object.assign(window, { catalogLoadingFrames: states })
      new MutationObserver(() => {
        if (document.body.textContent?.includes('正在加载官方型号目录')) states.push('loading')
      }).observe(document.body, { childList: true, subtree: true, characterData: true })
    })
    await controls.openModels()
    await controls.clickBrand('openai')
    await expect(controls.modelMenu.locator(`[cmdk-item][data-value="${firstId}"]`)).toContainText('已保存目录')
    for (let cycle = 0; cycle < 2; cycle++) {
      for (const brand of brands) {
        await controls.clickBrand(brand)
        await expect(controls.modelMenu.getByRole('option').first()).toBeVisible()
        const bounds = await controls.dialog.boundingBox()
        assert.equal(bounds?.width, 416)
        assert.equal(bounds?.height, 392)
        assert.equal(hash(brand), fingerprints[brand])
      }
      await controls.closeMenu()
      await controls.openModels()
    }
    await controls.clickBrand('openai')
    await controls.snapshot(`${phase}-saved-openai`)
    await controls.clickBrand('anthropic')
    await controls.snapshot(`${phase}-saved-claude`)
    assert.deepEqual(await renderer.evaluate(() => (window as unknown as {catalogLoadingFrames: string[]}).catalogLoadingFrames), [])
    await controls.closeMenu()
  }
  await inspect('first-restart')
  context = await context.restart()
  await inspect('second-restart')
  record.fingerprints = fingerprints
  record.checks = [
    'Offline empty-cache upgrade persists all nine verified official catalogs before rendering.',
    'Two full app restarts restore a distinct previously saved revision, with zero loading-message DOM frames.',
    'Nine brands, two browsing cycles per restart and menu reopening retain 416×392 and byte-identical persistent catalogs.',
    'Supplier model discovery remains unused; no paid inference was sent.'
  ]
}, { offline: true, emptyFailedCache: true })
