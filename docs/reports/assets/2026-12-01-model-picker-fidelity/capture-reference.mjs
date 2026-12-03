import { chromium } from '@stablyai/playwright-test'
import { readFile, writeFile } from 'node:fs/promises'

const evidence = import.meta.dirname
const browser = await chromium.launch({
  headless: true,
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
})
const measurements = {}
try {
  for (const name of ['model-picker', 'effort-slider']) {
    const html = await readFile(`/private/tmp/tavro-${name}-reference.html`, 'utf8')
    const url = [...html.matchAll(/https:\/\/cdn\.21st\.dev\/[^"<>\\\s]+\.html/g)]
      .map((match) => match[0])
      .find((value) => value.includes(`/${name}/default/`))
    if (!url) throw new Error(`Missing public preview for ${name}`)
    const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 })
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 })
    await page.locator(name === 'model-picker' ? '[role=option]' : '[role=slider]').first().waitFor()
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(500)
    measurements[name] = await page.evaluate(() => {
      const selectors = ['html', 'body', '[data-slot=popover-trigger]', '[data-slot=popover-content]', '[role=tablist]', '[role=tab]', 'input', '[role=listbox]', '[role=option]', '[role=radiogroup]', '[role=radio]', '[data-slot=effort-slider]', '[data-slot=effort-slider] > div', '[role=slider]']
      return Object.fromEntries(selectors.map((selector) => [selector, [...document.querySelectorAll(selector)].map((element) => {
        const s = getComputedStyle(element)
        const r = element.getBoundingClientRect()
        return { text: element.textContent?.slice(0, 200), class: element.getAttribute('class'), box: { x:r.x,y:r.y,width:r.width,height:r.height }, styles: Object.fromEntries(['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','backgroundColor','color','borderRadius','boxShadow','padding','gap','animationDuration','transitionDuration'].map((name) => [name,s[name]])) }
      })]))
    })
    measurements[name].url = url
    await page.screenshot({ path: `${evidence}/reference-${name}.png` })
    await page.close()
  }
  await writeFile(`${evidence}/reference-measurements.json`, JSON.stringify(measurements, null, 2))
  console.log(JSON.stringify(Object.fromEntries(Object.entries(measurements).map(([key, value]) => [key, {url:value.url, panel:value['[data-slot=popover-content]'] ?? value['[data-slot=effort-slider]'],slider:value['[role=slider]']}]))))
} finally {
  await browser.close()
}
