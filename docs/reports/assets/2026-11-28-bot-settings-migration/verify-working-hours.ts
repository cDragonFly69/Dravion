import assert from 'node:assert/strict'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import type { Bot } from '../../../../src/shared/bot-types'

export async function verifyWorkingHours(
  page: Page,
  readBot: () => Promise<Bot>,
  checks: string[]
) {
  await page.getByRole('button', { name: '设置时间', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: '工作时间', exact: true })
  await dialog.getByLabel('时区', { exact: true }).fill('Asia/Shanghai')
  await dialog.getByLabel('开始时间', { exact: true }).first().fill('09:00')
  await dialog.getByLabel('结束时间', { exact: true }).first().fill('18:00')
  await dialog.getByRole('button', { name: '添加时段', exact: true }).click()
  await dialog.getByLabel('开始时间', { exact: true }).nth(1).fill('22:00')
  await dialog.getByLabel('结束时间', { exact: true }).nth(1).fill('02:00')
  await dialog.getByRole('button', { name: '保存', exact: true }).click()
  await expect(dialog).toHaveCount(0)
  const saved = (await readBot()).workHours
  assert.ok(saved)
  assert.equal(saved.timeZone, 'Asia/Shanghai')
  assert.equal(saved.windows.length, 2)
  assert.equal(saved.windows[1].startMinute, 1320)
  assert.equal(saved.windows[1].endMinute, 120)
  await page.getByRole('button', { name: '设置时间', exact: true }).click()
  await dialog.getByLabel('时区', { exact: true }).fill('Europe/London')
  await dialog.getByRole('button', { name: '取消', exact: true }).click()
  assert.deepEqual((await readBot()).workHours, saved)
  checks.push(
    'Working hours save the time zone and multiple/overnight windows; Cancel preserves saved values'
  )
  return { saved, dialog }
}

export async function verifyNarrowWorkingHours(page: Page, evidence: string, checks: string[]) {
  const dialog = page.getByRole('dialog', { name: '工作时间', exact: true })
  await page.setViewportSize({ width: 380, height: 800 })
  await page.waitForFunction(() => !document.documentElement.classList.contains('dark'))
  await expect(dialog).toBeVisible()
  await dialog.evaluate(async (element) => {
    await Promise.all(element.getAnimations().map((animation) => animation.finished))
  })
  const narrowLayout = await dialog.evaluate((element) => {
    const style = getComputedStyle(element)
    return {
      innerWidth,
      innerHeight,
      bounds: element.getBoundingClientRect().toJSON(),
      maxHeight: style.maxHeight,
      maxWidth: style.maxWidth,
      transform: style.transform
    }
  })
  const bounds = await dialog.boundingBox()
  assert.ok(
    bounds &&
      bounds.x >= 0 &&
      bounds.x + bounds.width <= 380 &&
      bounds.y >= 0 &&
      bounds.y + bounds.height <= 800,
    JSON.stringify(bounds)
  )
  await page.screenshot({
    path: path.join(evidence, 'bot-hours-light-narrow.png'),
    animations: 'disabled'
  })
  checks.push('Working hours dialog remains inside an actual 380x800 viewport in the light theme')

  return narrowLayout
}
