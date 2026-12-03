import { AUTOMATIC_INSTALL_ACTIVITY_RECHECK_MS } from './updater-state'
import { recordUpdaterLifecycle } from '../updater-lifecycle-diagnostics'

type AutomaticUpdateInstallDeferralPorts = {
  hasWorkingActivity: () => boolean
  isCurrentDownload: (version: string) => boolean
  automaticUpdatesEnabled: () => boolean
  onDeferred: (version: string) => void
  retry: () => void
}

export class AutomaticUpdateInstallDeferral {
  private timer: ReturnType<typeof setTimeout> | null = null

  constructor(private readonly ports: AutomaticUpdateInstallDeferralPorts) {}

  cancel(): void {
    if (!this.timer) {
      return
    }
    clearTimeout(this.timer)
    this.timer = null
  }

  waitForWork(version: string, automatic: boolean): boolean {
    if (!automatic || !this.ports.hasWorkingActivity()) {
      return false
    }
    this.ports.onDeferred(version)
    if (this.timer) {
      return true
    }
    recordUpdaterLifecycle('automatic_install_waiting_for_activity', {
      version: version || null,
      recheckMs: AUTOMATIC_INSTALL_ACTIVITY_RECHECK_MS
    })
    this.timer = setTimeout(() => {
      this.timer = null
      if (this.ports.isCurrentDownload(version) && this.ports.automaticUpdatesEnabled()) {
        this.ports.retry()
      }
    }, AUTOMATIC_INSTALL_ACTIVITY_RECHECK_MS)
    this.timer.unref?.()
    return true
  }
}
