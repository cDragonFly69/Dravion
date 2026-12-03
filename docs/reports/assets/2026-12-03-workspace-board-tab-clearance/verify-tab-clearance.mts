import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'

export async function verifyTabClearance(page: Page, evidence: string): Promise<void> {
  const captures: unknown[] = []
  const cdp = await page.context().newCDPSession(page)
  const activeTab = page.locator('[data-testid="sortable-tab"][data-active="true"]').first()
  await activeTab.dblclick()
  await activeTab.locator('[data-tab-rename-input]').fill('工作区面板与完整标签栏显示验证')
  await page.keyboard.press('Enter')
  const surfaces = [
    {
      name: 'workspace',
      trigger: '[data-workspace-board-trigger]',
      sheet: '[data-workspace-board-sheet]'
    },
    {
      name: 'agents',
      trigger: '[data-contextual-tour-target="agents-sidebar"]',
      sheet: '[data-agent-dashboard-sheet]'
    }
  ]
  const scenarios = [
    { name: 'desktop', width: 1280, height: 800, touch: false, header: 48 },
    { name: 'narrow', width: 900, height: 700, touch: false, header: 48 },
    { name: 'touch', width: 1280, height: 800, touch: true, header: 52 }
  ]
  try {
    for (const theme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
      await expect
        .poll(() => page.evaluate(() => document.documentElement.classList.contains('dark')))
        .toBe(theme === 'dark')
      for (const surface of surfaces) {
        await page.locator(surface.trigger).click()
        const sheet = page.locator(surface.sheet)
        await expect(sheet).toBeVisible()
        for (const scenario of scenarios) {
          await page.setViewportSize({ width: scenario.width, height: scenario.height })
          await cdp.send('Emulation.setTouchEmulationEnabled', {
            enabled: scenario.touch,
            maxTouchPoints: 1
          })
          await expect
            .poll(() => page.evaluate(() => matchMedia('(pointer: coarse)').matches))
            .toBe(scenario.touch)
          await page.mouse.move(scenario.width - 30, scenario.height - 30)
          const bounds = await page.evaluate((selector) => {
            const panel = document.querySelector<HTMLElement>(selector)!
            const tab = document.querySelector<HTMLElement>(
              '[data-testid="sortable-tab"][data-active="true"]'
            )!
            const strip =
              tab.closest<HTMLElement>('[data-tab-group-strip-id]') ??
              tab.closest<HTMLElement>('#titlebar-tabs')!
            const panelRect = panel.getBoundingClientRect()
            const tabRect = tab.getBoundingClientRect()
            const stripRect = strip.getBoundingClientRect()
            const close = tab.querySelector<HTMLElement>('[data-tab-close-button]')!
            const closeRect = close.getBoundingClientRect()
            const bottomHit = document.elementFromPoint(
              tabRect.left + tabRect.width / 2,
              tabRect.bottom - 2
            )
            const closeHit = document.elementFromPoint(
              closeRect.left + closeRect.width / 2,
              closeRect.top + closeRect.height / 2
            )
            return {
              panelTop: panelRect.top,
              tabBottom: tabRect.bottom,
              stripBottom: stripRect.bottom,
              headerHeight: Number.parseFloat(
                getComputedStyle(document.documentElement).getPropertyValue('--app-header-height')
              ),
              tabBottomClickable: tab.contains(bottomHit),
              tabCloseClickable: close.contains(closeHit),
              cropLeft: Math.max(0, Math.floor(panelRect.left))
            }
          }, surface.sheet)
          captures.push({
            theme,
            surface: surface.name,
            scenario: scenario.name,
            viewport: scenario,
            ...bounds
          })
          await page.screenshot({
            path: path.join(evidence, `tabs-${surface.name}-${scenario.name}-${theme}.png`),
            clip: {
              x: bounds.cropLeft,
              y: 0,
              width: scenario.width - bounds.cropLeft,
              height: 140
            },
            animations: 'disabled'
          })
          assert.equal(bounds.headerHeight, scenario.header)
          assert.equal(bounds.panelTop, bounds.headerHeight)
          assert.ok(bounds.panelTop >= bounds.stripBottom, 'Board overlaps the tab strip')
          assert.ok(bounds.tabBottomClickable, 'The board intercepts the bottom of the tab')
          assert.ok(bounds.tabCloseClickable, 'The board intercepts the tab close button')
        }
        await activeTab.click({
          position: { x: 60, y: (await activeTab.boundingBox())!.height - 2 }
        })
        await expect(activeTab).toHaveAttribute('data-active', 'true')
        await page.keyboard.press('Escape')
        await expect(sheet).toBeHidden()
        await page.locator(surface.trigger).click()
        await expect(sheet).toBeVisible()
        await page.keyboard.press('Escape')
        await expect(sheet).toBeHidden()
      }
    }
    await page.locator('[data-workspace-board-trigger]').click()
    await expect(page.locator('[data-workspace-board-sheet]')).toBeVisible()
    await activeTab.locator('[data-tab-close-button]').click()
    await expect(page.locator('[data-testid="sortable-tab"]')).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(page.locator('[data-workspace-board-sheet]')).toBeHidden()
  } finally {
    writeFileSync(
      path.join(evidence, 'tab-clearance.json'),
      `${JSON.stringify(captures, null, 2)}\n`
    )
    await cdp.detach()
  }
}
