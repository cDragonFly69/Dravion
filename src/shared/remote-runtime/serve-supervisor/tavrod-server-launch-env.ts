import { TAVROD_IDLE_TIMEOUT_ENV } from '../tavrod-lifecycle/tavrod-idle-exit'
import { TAVROD_MANAGED_ACTIVATION_ROOT_ENV } from './tavrod-managed-launch-env'

/** WSL-host launch marker; SSH guests and WSLg retain their original PATH. */
export const TAVROD_WSL_HOST_ENV = 'TAVRO_WSL_TAVROD_HOST'

/** Desktop-provided registry ID; guests cannot read it themselves. */
export const TAVROD_WSL_DISTRO_GUID_ENV = 'TAVRO_WSL_DISTRO_GUID'

/** The AppImage file `tavro serve` runs from: tavrod's slot has no Electron, so its browser helper launches this. */
export const TAVRO_SERVE_APPIMAGE_ENV = 'TAVRO_SERVE_APPIMAGE'

/**
 * What a client puts in a server's launch env. A user's own `tavrod` started from one of the
 * server's shells is not that server, so every pane scrubs these.
 */
export const TAVROD_SERVER_LAUNCH_ENV_KEYS = [
  // Not client-managed.
  TAVROD_MANAGED_ACTIVATION_ROOT_ENV,
  // Keeps the default idle window.
  TAVROD_IDLE_TIMEOUT_ENV,
  // Not a WSL host: no migration capabilities, no /mnt/c refusal, no account-push wait.
  TAVROD_WSL_HOST_ENV,
  TAVROD_WSL_DISTRO_GUID_ENV,
  // A user's own tavrod must look up its own installed app.
  TAVRO_SERVE_APPIMAGE_ENV
] as const
