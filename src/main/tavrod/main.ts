import '../memory/host-malloc-tunables-claim'
import '../ipc/pty/host-env/inherited-tavro-identity-claim'
import process from 'node:process'
import { main } from './serve-startup/tavrod-command-startup'
import { resolveTavrodExitCode } from './serve-startup/tavrod-exit-code'
import { reserveServeStdoutForReadiness } from '../server/serve-stdout-boundary'
import { runTavrodNativePreflightVerdict } from './native-runtime/tavrod-native-preflight'
import {
  TAVROD_PROFILE_PREFLIGHT_FLAG,
  TAVROD_STARTUP_PREFLIGHT_FLAG
} from '../../shared/remote-runtime/tavrod-distribution/tavrod-profile-preflight'
import { onNodePtyLoadFailure } from '../providers/pty/node-pty-load-failure'
import {
  confirmBundledTavrodStartupQualified,
  discardBundledTavrodStartupQualification,
  forgetBundledTavrodStartupQualification,
  preflightBundledTavrodStartup,
  runTavrodProfilePreflight
} from './runtime-launch/tavrod-profile-preflight'
import { assertTavrodServerRuntime } from './runtime-launch/tavrod-bundled-runtime'
import {
  formatTavrodNativePreflightReport,
  TAVROD_NATIVE_PREFLIGHT_FLAG
} from '../../shared/remote-runtime/tavrod-distribution/tavrod-native-preflight-report'
import {
  TAVROD_CANCEL_MANAGED_STOP_FLAG,
  TAVROD_COMPLETE_MANAGED_STOP_FLAG
} from '../../shared/remote-runtime/tavrod-lifecycle/tavrod-stop-request'
import {
  TAVROD_WINDOWS_BREAKAWAY_CONTRACT,
  WINDOWS_BREAKAWAY_LAUNCH_FLAG
} from '../../shared/remote-runtime/tavrod-lifecycle/windows-breakaway-launch'
import { runWindowsBreakawayLaunchIfRequested } from './runtime-launch/windows-breakaway-launcher'
import { parseArgs } from './serve-startup/tavrod-command-arguments'
import { TAVROD_RECLAIM_STALE_LOCK_FLAG } from '../../shared/remote-runtime/tavrod-lifecycle/tavrod-stale-lock-reclaim'
import { installFatalSignalListenerGuard } from '../crash-reporting/fatal-signal-listener-guard'

// A fatal V8 trap must crash, never spin on a JS fault-signal listener.
installFatalSignalListenerGuard()

function failStartup(error: unknown): void {
  console.error('tavrod: failed to start:', error)
  // Distinguish configuration refusals so supervisors cannot restart-spin on them.
  process.exit(resolveTavrodExitCode(error))
}

// A resolved plain-Node module graph proves the build guard; skip probes, ports and data-root locks.
if (process.argv.includes('--tavrod-smoke-load-check')) {
  // Activation loads lazily at startup; load it here so the guard still covers its graph.
  void import('../backend/core-runtime-activation').then(() => process.exit(0), failStartup)
} else if (process.argv[2] === '--tavrod-structured-provider-load-check') {
  // One-shot launch and stop commands must skip server startup and preflights.
  void import('./native-runtime/tavrod-structured-provider-smoke')
    .then(({ smokeLoadTavrodStructuredProviders }) => smokeLoadTavrodStructuredProviders())
    .then(() => process.exit(0))
    .catch(failStartup)
} else if (process.argv[2] === WINDOWS_BREAKAWAY_LAUNCH_FLAG) {
  runWindowsBreakawayLaunchIfRequested(TAVROD_WINDOWS_BREAKAWAY_CONTRACT, process.argv)
} else if (
  process.argv[2] === TAVROD_COMPLETE_MANAGED_STOP_FLAG ||
  process.argv[2] === TAVROD_CANCEL_MANAGED_STOP_FLAG
) {
  void import('./host-lifecycle/managed-stop/tavrod-managed-stop-command').then(
    ({ runTavrodManagedStopCommandAndExit }) =>
      runTavrodManagedStopCommandAndExit(process.argv.slice(2))
  )
} else if (process.argv[2] === TAVROD_RECLAIM_STALE_LOCK_FLAG) {
  void import('./instance-lock/tavrod-stale-lock-reclaim').then(
    ({ runTavrodStaleLockReclaimCommandAndExit }) =>
      runTavrodStaleLockReclaimCommandAndExit(process.argv.slice(2))
  )
} else {
  startTavrodProcess()
}

function startTavrodProcess(): void {
  try {
    const argv = process.argv.slice(2)
    if ((argv.includes('--help') || argv.includes('-h')) && parseArgs(argv).help) {
      void main(argv).catch(failStartup)
      return
    }
    assertTavrodServerRuntime()
    const flag = process.argv[2]
    if (flag === TAVROD_NATIVE_PREFLIGHT_FLAG && process.argv.length === 3) {
      void import('./native-runtime/node-pty-precondition').then(({ checkNodePtyPrecondition }) => {
        const verdict = checkNodePtyPrecondition()
        const report = formatTavrodNativePreflightReport(verdict.status, verdict.reason ?? null)
        process.stdout.write(`${report}\n`, () => process.exit(0))
      }, failStartup)
    } else if (
      (flag === TAVROD_STARTUP_PREFLIGHT_FLAG && process.argv.length === 4) ||
      (flag === TAVROD_PROFILE_PREFLIGHT_FLAG &&
        (process.argv.length === 4 || process.argv.length === 5))
    ) {
      void runTavrodProfilePreflight(process.argv[3], {
        nativeFeatures: flag === TAVROD_PROFILE_PREFLIGHT_FLAG,
        servedUserDataPath: process.argv[4]
      })
        // The owner reads EOF; lingering native handles must not keep this probe alive.
        .then(() => process.stdout.write('', () => process.exit(0)))
        .catch(failStartup)
    } else {
      // Stdout is the readiness API; send incidental diagnostics to stderr.
      reserveServeStdoutForReadiness()
      void preflightBundledTavrodStartup()
        .then((qualified) => {
          onNodePtyLoadFailure(() => void discardBundledTavrodStartupQualification())
          // Probe before deferred node-pty loading can crash this process; a slot qualified on this
          // unchanged host passed it on its last launch.
          if (runTavrodNativePreflightVerdict({ qualified }) !== 'ok') {
            forgetBundledTavrodStartupQualification()
          }
          return main()
        })
        .then(confirmBundledTavrodStartupQualified)
        .catch(failStartup)
    }
  } catch (error) {
    failStartup(error)
  }
}
