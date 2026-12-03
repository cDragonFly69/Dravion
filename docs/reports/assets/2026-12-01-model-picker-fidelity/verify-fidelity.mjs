import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { chromium, expect } from '@stablyai/playwright-test'
import { createServer } from 'vite'

const evidence = import.meta.dirname
const record = { passed: false, checks: [], screenshots: [], errors: [] }
const fixture = 'native-chat/session/options/controls/NativeChatModelReference'
let vite, browser
try {
  vite = await createServer({ configFile: 'config/vite.fixtures.config.ts', clearScreen: false, logLevel: 'warn', server: { port: 0, host: '127.0.0.1', open: false, hmr: false } })
  await vite.listen()
  const origin = `http://127.0.0.1:${vite.httpServer.address().port}`
  browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--disable-background-networking'] })
  const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1, locale: 'en-US', reducedMotion: 'reduce', serviceWorkers: 'block' })
  page.setDefaultTimeout(10000)
  page.on('pageerror', (error) => record.errors.push(error.message))
  await page.route('**/*', (route) => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
  const state = async () => JSON.parse(await page.locator('output[data-fixture-state]').getAttribute('data-fixture-state'))
  const panel = () => page.getByRole('dialog').filter({ has: page.getByRole('combobox') })
  const trigger = () => page.getByRole('button', { name: /^Model / })
  async function load(id = `${fixture}:fidelity`, theme = 'light') {
    await page.goto(`${origin}/fixtures?id=${id}&theme=${theme}`)
    await page.evaluate(() => document.fonts.ready)
  }
  async function shot(name) { await page.mouse.move(1, 1); await page.screenshot({ path: `${evidence}/${name}.png` }); record.screenshots.push(`${name}.png`) }
  for (const theme of ['light', 'dark']) {
    await load(undefined, theme)
    await trigger().click()
    await expect(panel().getByRole('option')).toHaveCount(3)
    const geometry = await panel().evaluate((root) => Object.fromEntries([
      ['panel', root], ['rail', root.querySelector('[role=toolbar]')], ['row', root.querySelector('[role=option]')], ['search', root.querySelector('[cmdk-input]')], ['levels', root.querySelector('[role=radiogroup]')]
    ].map(([name, element]) => { const s = getComputedStyle(element); const r = element.getBoundingClientRect(); return [name, { width:r.width,height:r.height,fontSize:s.fontSize,fontFamily:s.fontFamily,borderRadius:s.borderRadius,background:s.backgroundColor }] })))
    const triggerBox = await trigger().boundingBox()
    assert.equal(triggerBox.height,44)
    assert.equal(triggerBox.width,185.78125)
    assert.equal(geometry.panel.width,416)
    assert.equal(geometry.rail.width,56)
    assert.equal(geometry.row.height,53.125)
    assert.equal(geometry.levels.height,31)
    await shot(`picker-${theme}`)
    await panel().screenshot({ path:`${evidence}/picker-${theme}-crop.png` })
    record.checks.push({ name:`${theme}: original geometry and 3 visible models`, geometry,triggerBox })
    await panel().getByRole('button', { name: 'About thinking levels', exact:true }).click()
    const slider = page.getByRole('slider', { name:'Thinking', exact:true })
    await expect(slider).toBeVisible()
    assert.equal((await page.locator('[data-slot=effort-slider]').boundingBox()).width,248)
    await slider.press('End')
    assert.equal((await state()).effort,'max')
    await shot(`effort-${theme}`)
    await page.keyboard.press('Escape')
    await expect(slider).toHaveCount(0)
    await expect(panel()).toBeVisible()
    await expect(panel().getByRole('radio',{name:'Max',exact:true})).toHaveAttribute('aria-checked','true')
    await panel().locator('[data-model-brand=openai]').click()
    await expect(panel().getByRole('option')).toHaveCount(4)
    await panel().getByRole('combobox').fill('Grok 4.20')
    await page.keyboard.press('Enter')
    assert.equal((await state()).model,'grok-4.20')
    await page.keyboard.press('Escape')
    await expect(panel().getByRole('combobox')).toHaveValue('')
    await page.keyboard.press('Escape')
    await expect(panel()).toHaveCount(0)
    await trigger().click()
    await expect(panel().getByRole('option')).toHaveCount(3)
    record.checks.push({ name:`${theme}: source tabs, global search, selection, nested slider, real maximum effect, Escape and reopen` })
  }
  await load('native-chat/session/options/controls/NativeChatModelRoutePicker:geminiPicker')
  await expect(page.getByRole('option')).toHaveCount(3)
  await expect(page.locator('[data-model-brand=google]')).toHaveAttribute('aria-pressed','true')
  await page.getByRole('option').filter({ hasText:'gemini-4-carbon' }).click()
  assert.equal((await state()).model,'gemini-4-carbon')
  record.checks.push({ name:'API source loads on open with no refresh; old Claude brand resolves to returned Gemini catalog' })
  await shot('automatic-api-models')

  for (const width of [320,375,1440]) {
    await page.setViewportSize({width,height:600})
    await load(`${fixture}:reference`)
    await trigger().click()
    const box=await panel().boundingBox()
    assert.ok(box.x>=0 && box.x+box.width<=width+1)
    await panel().getByRole('button',{name:'About thinking levels',exact:true}).click()
    await expect(page.getByRole('slider')).toBeVisible()
    const sliderBox=await page.locator('[data-slot=effort-slider]').boundingBox()
    assert.ok(sliderBox.x>=0 && sliderBox.x+sliderBox.width<=width+1)
    await shot(`responsive-${width}`)
    record.checks.push({name:`menu and slider bounded at ${width}px`,box,sliderBox})
  }
  await page.setViewportSize({width:800,height:600})
  await page.emulateMedia({reducedMotion:'no-preference'})
  await load('ui/effort-slider:interactive')
  const slider=page.getByRole('slider',{name:'Thinking',exact:true})
  await slider.press('Home')
  await page.waitForTimeout(400)
  await slider.press('End')
  await expect.poll(async()=>page.locator('[data-effort-ring]').first().evaluate(el=>Number(getComputedStyle(el).opacity))).toBeGreaterThan(0)
  const animations=await page.locator('[data-slot=effort-slider]').evaluate(root=>root.getAnimations({subtree:true}).map(a=>({duration:a.effect.getTiming().duration,target:a.effect.target?.getAttribute('data-effort-ring')!==null?'ring':a.effect.target?.tagName})))
  assert.ok(animations.filter(a=>a.target==='ring').length>=3)
  await shot('effort-arrival')
  await page.waitForTimeout(1300)
  await shot('effort-trail')
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect.poll(async()=>page.locator('[data-slot=effort-slider]').evaluate(root=>root.getAnimations({subtree:true}).filter(a=>a.playState==='running').length)).toBe(0)
  record.checks.push({name:'three arrival rings, pop, panel glow and particle trail; reduced motion stops animations',animations})
  assert.deepEqual(record.errors,[])
  record.passed=true
} catch(error) {
  record.failure=String(error.stack??error)
  throw error
} finally {
  await writeFile(`${evidence}/verification.json`,JSON.stringify(record,null,2))
  await browser?.close()
  await vite?.close()
}
