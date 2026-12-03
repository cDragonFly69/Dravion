/**
 * Lets a WSL distro stop once its tavrod idle-stops with nothing left to keep (R40). The desktop's
 * holder keeps the distro up; it reads this request and ends after tavrod's pid exits.
 */
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { TAVROD_WSL_HOLDER_RELEASE_FILENAME } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-idle-exit'
import { writeSecureFile } from '../../../shared/secure-storage/secure-file'
import { TAVROD_WSL_HOST_ENV } from '../../../shared/remote-runtime/serve-supervisor/tavrod-server-launch-env'
import type { TavrodDaemonRetirement } from '../daemon/tavrod-daemon-retirement'

export function tavrodWslHolderReleasePath(userDataPath: string): string {
  return join(userDataPath, TAVROD_WSL_HOLDER_RELEASE_FILENAME)
}

/**
 * Only a WSL-host launch has a holder, and only a daemon that proved itself empty and left shows
 * no terminal would die with the distro. Why the launch marker: a setsid'd tavrod may lack WSL_DISTRO_NAME.
 */
export function idleStopMayReleaseWslHolder(
  env: NodeJS.ProcessEnv,
  daemon: TavrodDaemonRetirement
): boolean {
  return env[TAVROD_WSL_HOST_ENV] === '1' && daemon.retirement === 'retired'
}

export function requestTavrodWslHolderRelease(userDataPath: string, pid = process.pid): void {
  writeSecureFile(tavrodWslHolderReleasePath(userDataPath), `${pid}\n`)
}

/**
 * A starting tavrod may be given work, so any earlier request no longer stands. WSL-host launches
 * only; never throws, so a locked or unwritable data root cannot fail a start or a stop.
 */
export function withdrawTavrodWslHolderRelease(
  userDataPath: string,
  env: NodeJS.ProcessEnv = process.env
): void {
  if (env[TAVROD_WSL_HOST_ENV] !== '1') {
    return
  }
  try {
    rmSync(tavrodWslHolderReleasePath(userDataPath), { force: true })
  } catch (error) {
    console.error('[tavrod] could not withdraw the WSL holder release request:', error)
  }
}
