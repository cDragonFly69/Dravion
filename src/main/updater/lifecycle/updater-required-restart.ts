import { app } from 'electron'
import type { UpdateStatus } from '../../../shared/updater/update-status-types'
import type { UpdateInstallTrigger } from './updater-state'
import type { TeamUpdateRestartScope } from './team-update-restart-record'
import {
  TeamUpdateRestartController,
  type TeamUpdateRestartInstallContext
} from './team-update-restart'
import { UpdaterRemoteStatus } from './updater-remote-status'

const DEFAULT_RESTART_DEADLINE_HOURS = 24

export type TeamRestartOptions = {
  scope: () => TeamUpdateRestartScope | undefined
  hasWorkingAgents: () => boolean
}

export abstract class UpdaterRequiredRestart extends UpdaterRemoteStatus {
  protected teamRestartOptions: TeamRestartOptions | undefined
  private lastTeamDownload: string | undefined

  protected readonly teamRestart = new TeamUpdateRestartController({
    scope: () => this.teamRestartOptions?.scope(),
    deadlineHours: (version) =>
      this.currentStatus.state === 'downloaded' &&
      (!this.currentStatus.installing || this.quitAndInstallInProgress) &&
      this.currentStatus.version === version &&
      this.isRequiredTeamUpdate(version)
        ? (this.getTeamUpdatePolicy?.()?.restartDeadlineHours ?? DEFAULT_RESTART_DEADLINE_HOURS)
        : undefined,
    hasWorkingActivity: () => this.hasWorkingUpdateActivity(),
    publish: (version, teamRestart) => {
      if (this.currentStatus.state === 'downloaded' && this.currentStatus.version === version) {
        this.sendStatus({
          ...this.currentStatus,
          ...this.requiredUpdateStatusFields(),
          teamRestart
        })
      }
    },
    install: (context) => this.quitAndInstall('team-policy', context)
  })

  protected hasWorkingUpdateAgents(): boolean {
    return this.teamRestartOptions?.hasWorkingAgents() ?? false
  }

  protected requestAutomaticInstall(): void {
    this.quitAndInstall('automatic')
  }

  snoozeRequiredUpdate(): Promise<void> {
    return this.teamRestart.snooze()
  }

  protected invalidateTeamRestart(): boolean {
    this.teamRestart.cancel()
    const status = this.currentStatus
    if (status.state !== 'downloaded' || !status.requiredByTeam || status.installing) {
      return false
    }
    const {
      teamRestart: _restart,
      requiredByTeam: _team,
      requiredByTavro: _tavro,
      ...download
    } = status
    if (this.isRequiredTeamUpdate(download.version)) {
      this.publishRequiredDownload(download)
      return true
    }
    this.sendStatus(download)
    return false
  }

  applyTeamPolicyBeforeQuit(): void {
    if (this.autoUpdater && this.implicitInstallOnQuit) {
      const version = this.getPendingInstallVersion()
      this.autoUpdater.autoInstallOnAppQuit =
        !this.isMacStagingDeferredToInstall() &&
        !this.shouldDeferTeamMacStaging() &&
        this.lastTeamDownload !== version &&
        !this.isRequiredTeamUpdate(version) &&
        this.allowsCurrentTeamUpdate(version)
    }
  }

  protected requiredUpdateStatusFields(): { requiredByTeam: true; requiredByTavro?: true } {
    return this.getTeamUpdatePolicy?.()?.emergency
      ? { requiredByTeam: true, requiredByTavro: true }
      : { requiredByTeam: true }
  }

  protected publishRequiredDownload(status: Extract<UpdateStatus, { state: 'downloaded' }>): void {
    this.lastTeamDownload = status.version
    this.sendStatus({ ...status, ...this.requiredUpdateStatusFields() })
    void this.teamRestart.verified(status.version, app.getVersion()).catch((error) => {
      console.warn('[updater] Could not save team restart state:', error)
    })
  }

  protected async performRecordedInstall(
    trigger: UpdateInstallTrigger,
    teamRestart?: TeamUpdateRestartInstallContext
  ): Promise<void> {
    const version = this.getPendingInstallVersion()
    if (trigger !== 'team-policy' && this.isRequiredTeamUpdate(version)) {
      await this.teamRestart.recordAttempt(version, false).catch((error) => {
        console.warn('[updater] Could not record team install attempt:', error)
      })
    }
    await this.performQuitAndInstall(trigger, teamRestart)
  }

  protected sendInstallFailureStatus(status: UpdateStatus): void {
    const version = this.getPendingInstallVersion()
    super.sendInstallFailureStatus(
      status.state === 'error' &&
        this.isRequiredTeamUpdate(version) &&
        this.teamRestart.exhausted(version)
        ? { ...status, version, ...this.requiredUpdateStatusFields(), retryable: false }
        : status
    )
  }

  protected abstract quitAndInstall(
    trigger?: UpdateInstallTrigger,
    teamRestart?: TeamUpdateRestartInstallContext
  ): void
}
