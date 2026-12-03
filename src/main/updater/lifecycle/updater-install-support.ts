import { hasInProcessTerminalSessions } from '../../ipc/pty/provider/kill-all'
import { prepareRendererForUpdate } from '../../window/renderer-relays/native-unload-coordinator'
import { wslMoveInstallHold } from './updater-wsl-move-install-hold'
import { app } from 'electron'
import { updaterCodedMessage } from '../../../shared/updater/updater-failure-copy'
import {
  isWindowsSignatureCheckUnavailableFailure,
  isWindowsSignatureMismatchFailure
} from '../../../shared/updater/updater-windows-signature-check'
import { redactLinuxPackageInstallText } from '../linux-package/linux-package-install-diagnostic'
import { getTrackedLinuxPackageArtifact } from '../linux-package/linux-package-update-recovery'
import { recordUpdaterLifecycle } from '../updater-lifecycle-diagnostics'
import { disarmUpdateInstallExitWatchdog } from '../update-install-exit-watchdog'
import { resetMacInstallState } from '../mac-install/updater-mac-install'
import type {
  LinuxPackageInstallRecovery,
  UpdateStatus
} from '../../../shared/updater/update-status-types'
import { compareVersions } from '../releases/updater-fallback'
import { AUTO_UPDATE_RETRY_INTERVAL_MS, type UpdateInstallTrigger } from './updater-state'
import { UpdaterCheckState } from './updater-check-state'
import { releaseServeSupervisorPark } from './serve-supervisor-install-park'
import { AutomaticUpdateInstallDeferral } from './automatic-update-install-deferral'
import type { TeamUpdateRestartInstallContext } from './team-update-restart'
import { runUpdaterPreQuitCleanup } from './updater-pre-quit-cleanup'
import {
  managesUpdates,
  teamAllowsUpdate,
  type TeamUpdatePolicy
} from '../releases/updater-release-policy'

export abstract class UpdaterInstallSupport extends UpdaterCheckState {
  private readonly automaticInstallDeferral = new AutomaticUpdateInstallDeferral({
    hasWorkingActivity: () => this.hasWorkingUpdateActivity(),
    isCurrentDownload: (version) =>
      this.currentStatus.state === 'downloaded' && this.currentStatus.version === version,
    automaticUpdatesEnabled: () => this.getAutomaticUpdates?.() === true,
    onDeferred: (version) => {
      this.resetQuitForUpdateState()
      this.sendToMainWindow('updater:quitAndInstallAborted')
      this.sendStatus({ state: 'downloaded', version }, { force: true })
    },
    retry: () => this.requestAutomaticInstall()
  })

  protected configureTeamReleaseChannel(
    team: TeamUpdatePolicy | undefined,
    includePrerelease: boolean
  ): void {
    const managed = Boolean(team?.updateChannel || team?.minimumVersion || team?.forceUpdates)
    if (managed || this.teamControlledPrerelease) {
      this.getAutoUpdater().allowPrerelease = includePrerelease
      this.teamControlledPrerelease = managed
    }
  }

  protected pinTeamApprovedReleaseFeed(
    url: string,
    policy: TeamUpdatePolicy | undefined,
    tags: readonly string[]
  ): void {
    this.teamUpdateApproval = { policy, tags }
    this.getAutoUpdater().setFeedURL({ provider: 'generic', url })
  }

  protected allowsCurrentTeamUpdate(version: string): boolean {
    return teamAllowsUpdate(
      this.getTeamUpdatePolicy?.(),
      this.teamUpdateApproval,
      version,
      this.activeUpdateSource === 'release' && !this.isPinnedBuildActive
    )
  }

  protected holdUpdateForTeamPolicy(version: string, scheduleRetry = true): boolean {
    if (this.allowsCurrentTeamUpdate(version)) {
      return false
    }
    if (this.autoUpdater) {
      this.autoUpdater.autoInstallOnAppQuit = false
    }
    this.finishActiveUpdateCheckAttempt()
    this.clearBackgroundCheckLaunchPending()
    this.clearAvailableUpdateContext()
    this.restoreReleaseUpdateSource()
    this.sendStatus({ state: 'error', ...updaterCodedMessage('teamUpdatePolicy') })
    if (scheduleRetry) {
      this.scheduleAutomaticUpdateCheck(AUTO_UPDATE_RETRY_INTERVAL_MS)
    }
    return true
  }

  protected shouldDeferTeamMacStaging(): boolean {
    return process.platform === 'darwin' && managesUpdates(this.getTeamUpdatePolicy?.())
  }

  protected shouldAcceptDownloadedUpdate(version: string, obsolete: boolean): boolean {
    // MacUpdater reads this flag after it emits update-downloaded, before handing the ZIP to Squirrel.
    if (this.autoUpdater && this.shouldDeferTeamMacStaging()) {
      this.macTeamDownloadDeferred = true
      this.autoUpdater.autoInstallOnAppQuit = false
    }
    return !obsolete && !this.holdUpdateForTeamPolicy(version)
  }

  protected getKnownReleaseUrl(): string | undefined {
    return this.availableReleaseUrl ?? undefined
  }

  protected hasInstallableDownloadedVersion(): boolean {
    return (
      this.availableVersion !== null &&
      // Local and pinned builds may intentionally downgrade.
      (this.activeUpdateSource !== 'release' ||
        this.isPinnedBuildActive ||
        compareVersions(this.availableVersion, app.getVersion()) > 0)
    )
  }

  protected getPendingInstallVersion(): string {
    if (this.availableVersion) {
      return this.availableVersion
    }
    if (this.currentStatus.state === 'downloading' || this.currentStatus.state === 'downloaded') {
      return this.currentStatus.version
    }
    if (
      this.currentStatus.state === 'error' &&
      this.currentStatus.recovery?.kind === 'linux-package-install'
    ) {
      return this.currentStatus.recovery.version
    }
    return ''
  }

  protected deferHeadlessServeInstall(phase: 'download' | 'install', version: string): boolean {
    if (this.updateInstallMode !== 'unsupported-headless-serve') {
      return false
    }
    const diagnosticVersion = version || 'unknown'
    if (this.lastInstallDeferralVersion[phase] !== diagnosticVersion) {
      this.lastInstallDeferralVersion[phase] = diagnosticVersion
      recordUpdaterLifecycle(
        'headless_serve_install_deferred',
        { phase, version: version || null },
        {
          level: 'warn',
          message: 'Update install deferred while hosting tavro serve'
        }
      )
    }
    this.sendErrorStatus(
      'This tavro serve process was not started by an update-capable supervisor. Keep it running and update Tavro through its service manager.',
      true
    )
    return true
  }

  protected getCheckFailureKey(message: string, userInitiated?: boolean): string {
    return `${userInitiated ? 'user' : 'auto'}:${message}`
  }

  protected canProceedWithInstall(
    version: string,
    trigger: UpdateInstallTrigger,
    teamRestart: TeamUpdateRestartInstallContext | undefined,
    retryTeamPolicyInstall: (() => void) | undefined
  ): boolean {
    if (teamRestart && !teamRestart.isCurrent()) {
      this.cancelAutomaticInstall(version)
      this.sendToMainWindow('updater:quitAndInstallAborted')
      return false
    }
    if (
      this.holdUpdateForTeamPolicy(version) ||
      (trigger === 'team-policy' && (!teamRestart || !this.isRequiredTeamUpdate(version)))
    ) {
      this.resetQuitForUpdateState()
      this.sendToMainWindow('updater:quitAndInstallAborted')
      return false
    }
    const automatic = trigger === 'automatic'
    if (automatic && this.getAutomaticUpdates?.() !== true) {
      this.cancelAutomaticInstall(version)
      return false
    }

    const wslHold = wslMoveInstallHold()
    if (this.automaticInstallDeferral.waitForWork(version, automatic)) {
      return false
    }
    if (trigger === 'team-policy' && this.hasWorkingUpdateActivity()) {
      this.deferTeamPolicyInstall(version, teamRestart, retryTeamPolicyInstall)
      return false
    }
    if (!wslHold) {
      return true
    }

    recordUpdaterLifecycle(wslHold.lifecycleEvent, { version: version || null })
    this.resetQuitForUpdateState()
    this.sendToMainWindow('updater:quitAndInstallAborted')
    this.sendInstallFailureStatus({
      state: 'error',
      version,
      retryAction: 'install',
      message: wslHold.message
    })
    return false
  }

  private deferTeamPolicyInstall(
    version: string,
    teamRestart: TeamUpdateRestartInstallContext | undefined,
    retry: (() => void) | undefined
  ): void {
    this.resetQuitForUpdateState()
    this.sendToMainWindow('updater:quitAndInstallAborted')
    this.sendStatus({ state: 'downloaded', version }, { force: true })
    if (teamRestart && retry) {
      void teamRestart.deferForActivity(retry).catch((error) => {
        console.warn('[updater] Could not defer team restart:', error)
      })
    }
  }

  protected abstract hasWorkingUpdateAgents(): boolean

  protected hasWorkingUpdateActivity(): boolean {
    return this.hasWorkingUpdateAgents() || hasInProcessTerminalSessions()
  }

  protected abstract requestAutomaticInstall(): void
  protected abstract isRequiredTeamUpdate(version: string): boolean

  protected async prepareAutomaticInstall(version: string): Promise<boolean> {
    const window = this.getMainWindow()
    if (window && !window.isDestroyed() && !window.webContents.isDestroyed()) {
      this.cancelAutomaticInstallPreparation = await prepareRendererForUpdate(window.webContents)
      if (!this.cancelAutomaticInstallPreparation) {
        this.resetQuitForUpdateState()
        this.sendInstallFailureStatus({
          state: 'error',
          version,
          retryAction: 'install',
          ...(this.canInstallOnNormalQuit(version) ? { installOnQuit: true } : {}),
          ...updaterCodedMessage('automaticInstallCheckpointFailed')
        })
        return false
      }
    }
    return true
  }

  protected cancelAutomaticInstall(version: string): void {
    this.resetQuitForUpdateState()
    this.sendStatus({ state: 'downloaded', version }, { force: true })
  }

  protected resetQuitForUpdateState(): void {
    this.cancelAutomaticInstallPreparation?.()
    this.cancelAutomaticInstallPreparation = null
    this.quitAndInstallInProgress = false
    this.quittingForUpdate = false
    this.updateInstallCommitted = false
    this.quitAndInstallNativeInvoked = false
    this.clearMacDeferredStagingTimer()
    disarmUpdateInstallExitWatchdog()
    resetMacInstallState()
    void releaseServeSupervisorPark()
  }

  protected cancelAutomaticInstallActivityRetry(): void {
    this.automaticInstallDeferral.cancel()
  }

  protected clearMacDeferredStagingTimer(): void {
    if (this.macDeferredStagingTimer) {
      clearTimeout(this.macDeferredStagingTimer)
      this.macDeferredStagingTimer = null
    }
  }

  /** macOS quitting re-stages a Squirrel-rejected update; elsewhere restart is not known to help. */
  protected getPreCommitInstallFailureMessage(): string {
    return process.platform === 'darwin'
      ? 'Could not restart to install the update. Quit and reopen Tavro, then try again.'
      : 'Could not start the update installer. Tavro remains open.'
  }

  /** Force repeated failures through the preload abort relay or identical retries leave the renderer stuck at its restart checkpoint. */
  protected sendInstallFailureStatus(status: UpdateStatus): void {
    this.sendStatus(status.state === 'error' ? { ...status, failurePhase: 'install' } : status, {
      force: true
    })
  }

  /** Preserve the native failure cause, including Linux manual-install instructions, for local and remote clients. */
  protected withInstallFailureCause(baseMessage: string, error: unknown): string {
    const raw = error instanceof Error ? error.message : typeof error === 'string' ? error : ''
    // Sanitize even without a tracked artifact so home paths, usernames and terminal escapes cannot leak into recovery cards.
    const redacted =
      redactLinuxPackageInstallText(raw, getTrackedLinuxPackageArtifact()?.path ?? null) ?? ''
    const cause = redacted.slice(0, this.installFailureCauseMaxLength)
    if (!cause || cause === 'Unknown error') {
      return baseMessage
    }
    // UpdateCard routes on this text; signature verdicts must not carry contradictory restart advice.
    if (
      isWindowsSignatureCheckUnavailableFailure(cause) ||
      isWindowsSignatureMismatchFailure(cause)
    ) {
      return cause
    }
    return `${baseMessage} (${cause})`
  }

  protected isQuitAndInstallHandoffActive(): boolean {
    return this.quitAndInstallInProgress
  }

  protected async runBeforeUpdateQuitCleanup(): Promise<void> {
    return runUpdaterPreQuitCleanup(this.onBeforeQuitCleanup, this.onBeforeQuitFailure)
  }

  protected abstract getActiveLinuxPackageRecovery(): LinuxPackageInstallRecovery | null
}
