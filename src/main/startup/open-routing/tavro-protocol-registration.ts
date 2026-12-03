import type { App } from 'electron'
import productIdentity from '../../../shared/product/product-identity.json'

/**
 * Registers Tavro and legacy Tavro schemes with Windows, which NSIS installs leave unregistered; macOS reads them from
 * Info.plist and Linux packages from the desktop entry. Only packaged desktop launches register,
 * so dev, test and serve runs never take over the machine's handler.
 */
export function registerTavroProtocolClient(
  app: Pick<App, 'isPackaged' | 'isDefaultProtocolClient' | 'setAsDefaultProtocolClient'>,
  options: { platform: NodeJS.Platform; desktopLaunch: boolean }
): boolean {
  if (options.platform !== 'win32' || !app.isPackaged || !options.desktopLaunch) {
    return false
  }
  let registered = false
  for (const scheme of [
    productIdentity.compatibility.protocolScheme,
    productIdentity.compatibility.legacyProtocolScheme
  ]) {
    if (app.isDefaultProtocolClient(scheme)) {
      continue
    }
    try {
      registered = app.setAsDefaultProtocolClient(scheme) || registered
    } catch (error) {
      console.warn(`[protocol] Failed to register ${scheme}:// links:`, error)
    }
  }
  return registered
}
