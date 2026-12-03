import type { ElectronApplication, Page } from '@stablyai/playwright-test'

export async function desktopFailureDiagnostics(
  app: ElectronApplication | undefined,
  page: Page | undefined
): Promise<Record<string, unknown>> {
  const result: Record<string, unknown> = {}
  if (app) {
    const [windows] = await Promise.allSettled([
      app.evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows().map((window) => ({
          id: window.id,
          visible: window.isVisible(),
          url: window.webContents.getURL(),
          loading: window.webContents.isLoading(),
          crashed: window.webContents.isCrashed(),
          preload: window.webContents.getLastWebPreferences().preload
        }))
      )
    ])
    result.windows = windows.status === 'fulfilled' ? windows.value : String(windows.reason)
  }
  if (page && !page.isClosed()) {
    result.pageUrl = page.url()
    const [body] = await Promise.allSettled([page.locator('body').innerText({ timeout: 2000 })])
    result.body = body.status === 'fulfilled' ? body.value.slice(0, 1800) : String(body.reason)
  }
  return result
}
