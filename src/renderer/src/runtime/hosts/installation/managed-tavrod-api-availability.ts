import type { ManagedTavrodPreloadApi } from '../../../../../preload/api/runtime/managed-tavrod-api'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'

/** Web fallback stubs cannot manage SSH hosts. */
export function getManagedTavrodApi(): ManagedTavrodPreloadApi | undefined {
  return isWebClientLocation() ? undefined : window.api.runtimeEnvironments.managedTavrod
}
