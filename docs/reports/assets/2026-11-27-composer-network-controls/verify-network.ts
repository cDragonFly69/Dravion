import assert from 'node:assert/strict'
import path from 'node:path'
import { expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'

export async function verifyNetwork({
  app,
  page,
  evidence,
  loopbackPort,
  record
}: {
  app: ElectronApplication
  page: Page
  evidence: string
  loopbackPort: number
  record: Record<string, unknown>
}): Promise<void> {
  await page.evaluate(() => {
    window.__store.getState().setRightSidebarWidth(360)
    window.__store.getState().setRightSidebarOpen(true)
  })
  const networkTab = page.getByRole('button', { name: '网络', exact: true })
  await networkTab.click()
  const panel = page.getByRole('region', { name: '网络', exact: true })
  await expect(panel).toBeVisible()
  await expect(panel.getByText('本机桌面', { exact: true })).toBeVisible()
  const filter = panel.getByRole('textbox', { name: '按应用、PID 或地址筛选' })
  await filter.fill(String(loopbackPort))
  // Electron's native window remains hidden; expose document visibility only in this test renderer.
  const simulateVisibility = (visible: boolean) =>
    page.evaluate((visible) => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: !visible })
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        value: visible ? 'visible' : 'hidden'
      })
      document.dispatchEvent(new Event('visibilitychange'))
    }, visible)
  await simulateVisibility(true)
  const realRows = panel.getByRole('list', { name: '网络连接' }).locator('li')
  await expect(realRows.first()).toBeVisible({ timeout: 15_000 })
  await expect(realRows.first()).toContainText('127.0.0.1')
  assert.ok((await realRows.allTextContents()).every((text) => text.includes(String(loopbackPort))))
  await realRows.first().locator('summary').click()
  await expect(realRows.first()).toContainText('首次观察')
  await expect(realRows.first()).toContainText('路线未知')
  await page.mouse.move(600, 300)
  await page.screenshot({
    path: path.join(evidence, 'network-real-dark.png'),
    animations: 'disabled'
  })
  record.realNetwork = {
    sampled: true,
    loopbackOnlyInScreenshot: true,
    rows: await realRows.count(),
    routeUnknown: true,
    firstObserved: true
  }

  await page.evaluate(() => window.__store.getState().setRightSidebarOpen(false))
  await expect(panel).toHaveCount(0)
  await app.evaluate(({ ipcMain }) => {
    const control = { calls: 0, error: false }
    globalThis.__networkUiFixture = control
    ipcMain.removeHandler('settings:managed-network:connections')
    ipcMain.handle('settings:managed-network:connections', (_event, scope) => {
      control.calls++
      if (control.error) {
        throw new Error('Network fixture sample unavailable')
      }
      return {
        scope,
        totalEntries: 2,
        entries: [
          {
            id: 'fixture-proxy',
            host: 'proxy-fixture.example.invalid',
            port: '443',
            protocol: 'HTTPS',
            source: 'executor',
            state: 'open',
            route: 'proxy',
            startedAt: 1795737600000,
            bytesSent: 3338,
            bytesReceived: 188416
          },
          {
            id: 'fixture-unknown',
            host: 'unknown-fixture.example.invalid',
            port: '443',
            protocol: 'TCP',
            source: 'system',
            processName: 'Fixture process',
            pid: 42,
            state: 'open',
            route: null,
            startedAt: 1795737600000,
            bytesSent: null,
            bytesReceived: null
          }
        ]
      }
    })
  })
  await page.getByRole('button', { name: '切换右侧边栏', exact: true }).click()
  await networkTab.click()
  await expect(panel).toBeVisible()
  await panel.getByRole('tab', { name: '受管连接', exact: true }).click()
  const fixtureRows = panel.getByRole('list', { name: '网络连接' }).locator('li')
  await expect(fixtureRows).toHaveCount(2)
  const proxy = fixtureRows.filter({ hasText: 'proxy-fixture' })
  const unknown = fixtureRows.filter({ hasText: 'unknown-fixture' })
  await expect(proxy).toContainText('代理')
  await expect(proxy).toContainText('3.26')
  await expect(unknown).toContainText('路线未知')
  assert.equal((await unknown.innerText()).match(/未知/g)?.length, 3)
  await filter.fill('智能体')
  await expect(fixtureRows).toHaveCount(1)
  await filter.fill('')
  await expect(fixtureRows).toHaveCount(2)
  for (const theme of ['dark', 'light']) {
    await page.evaluate(
      (theme) => window.__store.getState().updateSettingsOrThrow({ theme }),
      theme
    )
    await expect(page.locator('html')).toHaveClass(theme === 'dark' ? /dark/ : /^(?!.*dark).*$/)
    await page.mouse.move(600, 300)
    await page.screenshot({
      path: path.join(evidence, `network-fixture-${theme}.png`),
      animations: 'disabled'
    })
    assert.notEqual(
      await page
        .locator('[data-composer-control="permissions"] button')
        .first()
        .evaluate((element) => getComputedStyle(element).color),
      await page
        .locator('[data-composer-control="attach"] button')
        .first()
        .evaluate((element) => getComputedStyle(element).color)
    )
  }
  record.themes = ['dark', 'light']
  const countCalls = () => app.evaluate(() => globalThis.__networkUiFixture.calls)
  const beforeRefresh = await countCalls()
  await expect.poll(countCalls, { timeout: 5000 }).toBeGreaterThan(beforeRefresh)
  await simulateVisibility(false)
  const hiddenCalls = await countCalls()
  await new Promise((resolve) => setTimeout(resolve, 2300))
  assert.equal(await countCalls(), hiddenCalls)
  await simulateVisibility(true)
  await expect.poll(countCalls).toBeGreaterThan(hiddenCalls)
  await page.evaluate(() => window.__store.getState().setRightSidebarOpen(false))
  await expect(panel).toHaveCount(0)
  const closedCalls = await countCalls()
  await new Promise((resolve) => setTimeout(resolve, 2300))
  assert.equal(await countCalls(), closedCalls)
  await page.getByRole('button', { name: '切换右侧边栏', exact: true }).click()
  await networkTab.click()
  await expect(panel).toBeVisible()
  await expect.poll(countCalls).toBeGreaterThan(closedCalls)
  record.refreshLifecycle = {
    visibleRefreshes: true,
    documentHiddenStops: true,
    sidebarClosedStops: true,
    reopenResumes: true
  }
  await app.evaluate(() => {
    globalThis.__networkUiFixture.error = true
  })
  await expect(panel.getByRole('alert')).toContainText('Network fixture sample unavailable', {
    timeout: 5000
  })
  await app.evaluate(() => {
    globalThis.__networkUiFixture.error = false
  })
  await expect(panel.getByRole('alert')).toHaveCount(0, { timeout: 5000 })
  record.networkErrorRecovery = true

  await page.setViewportSize({ width: 1000, height: 700 })
  await page.evaluate(() => window.__store.getState().setRightSidebarWidth(280))
  await expect(panel).toBeVisible()
  assert.equal(await panel.evaluate((el) => el.scrollWidth > el.clientWidth), false)
  await page.screenshot({
    path: path.join(evidence, 'network-narrow-light.png'),
    animations: 'disabled'
  })
  record.narrowWindow = { width: 1000, sidebar: 280, horizontalOverflow: false }
}
