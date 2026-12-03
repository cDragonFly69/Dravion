import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { chromium, expect } from '@stablyai/playwright-test'

const evidence = import.meta.dirname
const baseline = process.argv.includes('--baseline')
const prefix = baseline ? 'baseline-' : ''
const record = { passed: false, hidden: true, syntheticState: true, checks: [], errors: [] }
let vite
let browser
let page
try {
  vite = await createServer({
    configFile: 'config/vite.fixtures.config.ts', clearScreen: false, logLevel: 'warn',
    server: { port: 0, host: '127.0.0.1', open: false, hmr: false }
  })
  await vite.listen()
  browser = await chromium.launch({ headless: true, channel: 'chrome' })
  page = await browser.newPage({ viewport: { width: 1000, height: 760 }, deviceScaleFactor: 1 })
  page.setDefaultTimeout(12000)
  page.on('pageerror', (error) => record.errors.push(error.message))
  await page.goto(`http://127.0.0.1:${vite.httpServer.address().port}/fixtures.html?worker=1`)
  await page.waitForFunction(() => Boolean(window.__orcaComponentFixtureHost))
  const render = async (name, theme = 'dark', component = 'NativeChatSessionOptionPickers') => {
    await page.evaluate(([id, theme]) => window.__orcaComponentFixtureHost.render(id, theme), [
      `native-chat/session/options/controls/${component}:${name}`, theme
    ])
    await page.locator('#component-fixture-frame button').first().waitFor()
  }
  const triggers = () => page.locator('#component-fixture-frame button[aria-haspopup="dialog"]')
  const state = async () => JSON.parse(await page.locator('output[data-fixture-state]').getAttribute('data-fixture-state'))
  const checkState = async (expected) => expect.poll(state).toEqual(expected)
  const close = async () => {
    await page.keyboard.press('Escape')
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
  }
  const point = async (index, last) => {
    const box = await page.locator('[data-slot="effort-slider"] [data-slot="slider"]').boundingBox()
    assert.ok(box)
    return { x: box.x + 2 + (box.width - 4) * index / last, y: box.y + box.height / 2 }
  }
  for (const theme of ['dark', 'light']) {
    for (const fixture of ['native', 'narrow', 'routed', 'routedNarrow']) {
      record.current = `${theme}: ${fixture} pointer selection`
      await render(fixture, theme)
      const routed = fixture.startsWith('routed')
      const original = await state()
      const levels = routed ? [undefined, 'low', 'medium', 'high', 'max'] : ['low', 'medium', 'high', 'max']
      const expected = (model, effort) => routed
        ? { app: original.app, providerId: original.providerId, model, ...(effort ? { effort } : {}) }
        : [{ id: 'model', value: model }, { id: 'effort', value: effort }]
      await triggers().nth(1).click()
      if (routed) {
        await expect(page.getByText('CC Switch', { exact: true })).toHaveCount(baseline ? 1 : 0)
        await expect(page.getByRole('button', { name: '刷新模型来源', exact: true })).toBeEnabled()
      }
      await page.getByRole('option', { name: 'gpt-6-astra', exact: true }).first().click()
      await checkState(expected('gpt-6-astra', 'max'))
      for (const index of [0, ...levels.map((_, i) => i), ...levels.map((_, i) => levels.length - i - 1)]) {
        record.current = `${theme}: ${fixture} click effort ${index}`
        const target = await point(index, levels.length - 1)
        await page.mouse.click(target.x, target.y)
        await checkState(expected('gpt-6-astra', levels[index]))
        await expect(page.getByRole('slider')).toHaveAttribute('aria-valuenow', String(index))
      }
      for (const [start, end] of [[0, levels.length - 1], [levels.length - 1, 0]]) {
        const before = await state()
        const from = await point(start, levels.length - 1)
        const to = await point(end, levels.length - 1)
        await page.mouse.move(from.x, from.y)
        await page.mouse.down()
        await page.mouse.move(to.x, to.y, { steps: 12 })
        assert.deepEqual(await state(), before, 'Pointer drag must preview until release')
        await page.mouse.up()
        await checkState(expected('gpt-6-astra', levels[end]))
      }
      await close()
      await triggers().nth(1).click()
      await expect(page.getByRole('option', { name: 'gpt-6-astra', exact: true }).first()).toHaveAttribute('aria-current', 'true')
      await expect(page.getByRole('slider')).toHaveAttribute('aria-valuenow', '0')
      if (routed) {
        await page.getByRole('button', { name: '刷新模型来源', exact: true }).click()
        await checkState(expected('gpt-6-astra', undefined))
      }
      await page.screenshot({ path: `${evidence}/${prefix}pointer-${fixture}-${theme}.png`, animations: 'disabled' })
      await close()
      record.checks.push(`${theme}/${fixture}: model pointer selection; every effort stop clicked in both directions; repeated same stop; bidirectional drag saves on release; reopen retains values${routed ? '; refresh remains clickable' : ''}`)
    }
  }
  for (const theme of ['dark', 'light']) {
    await render('native', theme)
    assert.equal(await triggers().count(), 2)
    await expect(triggers().nth(0)).toHaveAccessibleName(/API/)
    await expect(triggers().nth(1)).toHaveAccessibleName(/模型.*gpt-6.2-astra.*Max/)
    await triggers().nth(1).press('ArrowDown')
    await page.getByRole('slider').press('Home')
    await checkState([{ id: 'model', value: 'gpt-6.2-astra' }, { id: 'effort', value: 'low' }])
    await page.getByRole('option', { name: 'gpt-6-astra', exact: true }).click()
    await checkState([{ id: 'model', value: 'gpt-6-astra' }, { id: 'effort', value: 'low' }])
    await expect(page.getByRole('slider')).toBeVisible()
    await page.getByRole('slider').press('End')
    await checkState([{ id: 'model', value: 'gpt-6-astra' }, { id: 'effort', value: 'max' }])
    await page.screenshot({ path: `${evidence}/model-effort-${theme}.png`, animations: 'disabled' })
    await expect(page.getByRole('textbox', { name: 'Draft' })).toHaveValue('Preserve this draft')
    await close()
    await render('routed', theme)
    const before = await state()
    await triggers().nth(0).click()
    await expect(page.getByRole('button', { name: 'Second API', exact: true })).toBeVisible()
    assert.equal(await page.getByRole('slider').count(), 0)
    assert.equal(await page.getByRole('combobox').count(), 0)
    await page.screenshot({ path: `${evidence}/source-${theme}.png`, animations: 'disabled' })
    await page.getByRole('button', { name: 'Second API', exact: true }).click()
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
    const next = { ...before, providerId: `ccs-${'c'.repeat(64)}` }
    await checkState(next)
    await expect(triggers().nth(0)).toHaveText('Second API')
    await triggers().nth(1).click()
    assert.equal(await page.getByRole('group', { name: 'API 供应商与订阅账号' }).count(), 0)
    await page.getByRole('slider').press('Home')
    const { effort: _effort, ...defaultRoute } = next
    await checkState(defaultRoute)
    await page.getByRole('slider').press('ArrowRight')
    await checkState({ ...defaultRoute, effort: 'low' })
    await page.getByRole('option', { name: 'gpt-6-astra', exact: true }).first().click()
    await checkState({ ...defaultRoute, model: 'gpt-6-astra', effort: 'low' })
    await triggers().nth(0).click()
    await expect(page.getByRole('button', { name: 'Fixture API', exact: true })).toBeVisible()
    await triggers().nth(1).click()
    await expect(page.getByRole('slider')).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(1)
    await page.screenshot({ path: `${evidence}/split-${theme}.png`, animations: 'disabled' })
    await close()
    record.checks.push(`${theme}: sources and model/effort separated; source-only, model-only, effort/default saves preserve other settings; menus switch without focus race`)
  }
  await render('routedNarrow')
  const boxes = await triggers().evaluateAll((els) => els.map((el) => {
    const { x, y, width, height } = el.getBoundingClientRect(); return { x, y, width, height }
  }))
  assert.ok(boxes[0].x + boxes[0].width <= boxes[1].x)
  assert.ok(boxes.every((box) => box.width >= 32 && box.height >= 32))
  const frameBox = await page.locator('#component-fixture-frame').boundingBox()
  assert.ok(boxes[1].x + boxes[1].width <= frameBox.x + frameBox.width, 'Toolbar must fit the narrow pane')
  await triggers().nth(1).click()
  const saved = await state()
  const slider = page.locator('[data-slot="effort-slider"] [data-slot="slider"]')
  const box = await slider.boundingBox()
  await page.mouse.move(box.x + box.width - 10, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + 2, box.y + box.height / 2, { steps: 10 })
  assert.deepEqual(await state(), saved, 'Drag preview must not write before release')
  await page.mouse.up()
  const { effort: _effort, ...defaultRoute } = saved
  await checkState(defaultRoute)
  await page.screenshot({ path: `${evidence}/narrow-split.png`, animations: 'disabled' })
  await close()
  record.checks.push('280px pane: nonoverlapping 32px controls; drag previews, pointer release commits once')
  await render('noEffort')
  await triggers().nth(1).click()
  assert.equal(await page.getByRole('slider').count(), 0)
  await close()
  await render('locked')
  const locked = await state()
  await triggers().nth(1).click()
  await expect(page.getByRole('slider')).toBeDisabled()
  await page.getByRole('slider').press('Home')
  assert.deepEqual(await state(), locked)
  await close()
  await render('refused')
  const refused = await state()
  await triggers().nth(1).click()
  await page.getByRole('slider').press('Home')
  await page.getByRole('alert').filter({ hasText: 'Synthetic provider refusal' }).first().waitFor()
  assert.deepEqual(await state(), refused)
  await close()
  record.checks.push('No fabricated effort levels; busy source read-only; rejected save shows error and retains actual route')
  for (const [fixture, id, enabled] of [['claudeFast', 'fastMode', true], ['codexFast', 'serviceTier', 'fast']]) {
    await render(fixture)
    const before = await state()
    await triggers().nth(1).click()
    const fast = page.getByRole('toolbar').getByRole('button', { name: '快速', exact: true })
    await expect(page.locator(`[data-option-id="${id}"]`)).toHaveCount(1)
    await fast.click()
    await checkState(before.map((entry) => entry.id === id ? { ...entry, value: enabled } : entry))
    await expect(fast).toHaveAttribute('aria-pressed', 'true')
    await page.screenshot({ path: `${evidence}/${fixture}.png`, animations: 'disabled' })
    await fast.click()
    await checkState(before)
    await close()
  }
  await render('speedTiers')
  const beforeTiers = await state()
  await triggers().nth(1).click()
  await page.getByRole('toolbar').getByRole('button', { name: /速度/ }).click()
  await page.getByRole('menuitemradio', { name: 'Flex', exact: true }).click()
  await checkState(beforeTiers.map((entry) => entry.id === 'serviceTier' ? { ...entry, value: 'flex' } : entry))
  await expect(page.getByRole('slider')).toBeVisible()
  await close()
  for (const fixture of ['speedLocked', 'noEffort']) {
    await render(fixture)
    await triggers().nth(1).click()
    await expect(page.getByRole('toolbar').getByRole('button', { name: '快速', exact: true })).toBeDisabled()
    await close()
  }
  await render('speedRefused')
  const refusedSpeed = await state()
  await triggers().nth(1).click()
  await page.getByRole('toolbar').getByRole('button', { name: '快速', exact: true }).click()
  await page.getByText('Synthetic speed refusal', { exact: true }).waitFor()
  await checkState(refusedSpeed)
  await close()
  record.checks.push('Fast rail: Claude boolean and Codex Fast save independently; Flex still selectable; disabled/unsupported cannot write; refusal remains visible')
  for (const theme of ['dark', 'light']) {
    await render('geminiPicker', theme, 'NativeChatModelRoutePicker')
    const gemini = page.getByRole('toolbar').getByRole('button', { name: 'Gemini', exact: true })
    await gemini.click()
    await page.getByRole('option', { name: 'gemini-4-neon', exact: true }).waitFor()
    assert.equal(await page.getByRole('button', { name: 'Gemini', exact: true }).count(), 1)
    assert.equal(await page.getByRole('option', { name: 'Sonnet', exact: true }).count(), 0)
    await page.getByRole('option', { name: 'gemini-4-neon', exact: true }).click()
    await checkState({ client: 'claude', provider: `ccs-${'a'.repeat(64)}`, model: 'gemini-4-neon' })
    const img = gemini.locator('img')
    assert.equal(await img.evaluate((image) => image.complete && image.naturalWidth > 0), true)
    await page.screenshot({ path: `${evidence}/gemini-picker-${theme}.png`, animations: 'disabled' })
    await page.getByRole('button', { name: '全部 AI 提供商', exact: true }).click()
    await page.getByRole('combobox').fill('gemini-2.5-pro')
    await page.getByRole('combobox').press('ArrowDown')
    await page.getByRole('combobox').press('Enter')
    await checkState({ client: 'claude', provider: `ccs-${'a'.repeat(64)}`, model: 'gemini-2.5-pro' })
    record.checks.push(`${theme}: supplied model-picker layout, Gemini rail/icon/filter/search retain Claude client and Any provider`)
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await render('native')
  await triggers().nth(1).click()
  await page.getByRole('slider').press('Home')
  await checkState([{ id: 'model', value: 'gpt-6.2-astra' }, { id: 'effort', value: 'low' }])
  await close()
  assert.deepEqual(record.errors, [])
  record.passed = true
} catch (error) {
  record.failure = String(error)
  if (page) {
    record.shell = await page.locator('body').ariaSnapshot()
    await page.screenshot({ path: `${evidence}/split-failure.png` })
  }
  throw error
} finally {
  await browser?.close()
  await vite?.close()
  record.cleanup = { browserClosed: !browser?.isConnected(), viteClosed: !vite?.httpServer?.listening }
  await writeFile(`${evidence}/${prefix}split-ui-result.json`, `${JSON.stringify(record, null, 2)}\n`)
  console.log(JSON.stringify(record))
}
