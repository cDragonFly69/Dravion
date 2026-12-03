import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { chromium } from '@stablyai/playwright-test'

const root = process.cwd()
const scratch = path.join(root, '.dravion/tavro-brand')
const evidence = import.meta.dirname
const browser = await chromium.launch({ headless: true, channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 })
  const svg = readFileSync(path.join(root, 'assets/brand/tavro-app-icon.svg'), 'utf8')
  const mark = readFileSync(path.join(root, 'assets/brand/tavro-mark.svg'), 'utf8')
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block}</style>${svg}`)
  const png = await page.screenshot({ omitBackground: true })
  writeFileSync(path.join(root, 'assets/brand/png/tavro-app-icon@2x.png'), png)
  writeFileSync(path.join(evidence, 'tavro-app-icon.png'), png)
  const iconset = path.join(scratch, 'Tavro.iconset')
  mkdirSync(iconset, { recursive: true })
  for (const size of [16, 32, 64, 128, 256, 512, 1024]) {
    const image = await page.evaluate(async ({ svg, size }) => {
      const image = new Image()
      image.src = `data:image/svg+xml;base64,${btoa(svg)}`
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = size
      canvas.getContext('2d')!.drawImage(image, 0, 0, size, size)
      return canvas.toDataURL('image/png').split(',')[1]
    }, { svg, size })
    const bytes = Buffer.from(image, 'base64')
    if (size <= 512 && size !== 64) writeFileSync(path.join(iconset, `icon_${size}x${size}.png`), bytes)
    if (size >= 32 && size !== 128) writeFileSync(path.join(iconset, `icon_${size / 2}x${size / 2}@2x.png`), bytes)
  }
  for (const [file, svgText, size] of [
    ['mobile/assets/icon.png', svg, 1024],
    ['mobile/assets/favicon.png', svg, 64],
    ['mobile/assets/adaptive-icon.png', mark, 1024],
    ['mobile/assets/splash-icon.png', mark, 1024],
    ['mobile/assets/notification-icon.png', mark, 96]
  ] as const) {
    const original = path.join(root, file)
    const baseline = path.join(scratch, 'baseline', file)
    if (!existsSync(baseline)) { mkdirSync(path.dirname(baseline), { recursive: true }); copyFileSync(original, baseline) }
    await page.setViewportSize({ width: size, height: size })
    await page.setContent(`<style>html,body{margin:0;background:transparent}svg{width:100vw;height:100vh;display:block}</style>${svgText}`)
    writeFileSync(original, await page.screenshot({ omitBackground: true }))
  }
} finally {
  await browser.close()
}
console.log('Rendered Tavro icons; browser closed')
