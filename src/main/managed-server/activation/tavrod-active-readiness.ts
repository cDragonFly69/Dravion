import { evaluateTavrodActivation, type TavrodActivationExpectation } from './tavrod-activation-gate'
import {
  tavrodLivenessProbeCommand,
  parseTavrodLiveness,
  type TavrodLaunchSpec,
  type TavrodReadinessParse
} from '../install/tavrod-remote-launch'
import {
  execTavrodRemote,
  launchTavrodAndAwaitReadiness,
  type TavrodRemoteExecTarget
} from '../install/tavrod-remote-runtime-control'
import {
  parseTavrodReadinessWaitOutput,
  readTavrodReadinessNowCommand
} from '../install/tavrod-remote-readiness-wait'
import type { ServeReadiness } from '../../server/serve-readiness'
import { withTavrodLogTail } from '../install/tavrod-remote-log-tail'
import type { RemoteHostPlatform } from '../../ssh/remote-host/ssh-remote-platform'

type TavrodReadinessFailureVerdict = 'exited' | 'unverifiable' | 'rejected'

export class TavrodActiveReadinessError extends Error {
  constructor(
    readonly verdict: TavrodReadinessFailureVerdict,
    message: string
  ) {
    super(message)
    this.name = 'TavrodActiveReadinessError'
  }
}

/** A launched tavrod that did not publish acceptable readiness; inspection failures stay the base error. */
export class TavrodLaunchReadinessError extends TavrodActiveReadinessError {
  constructor(verdict: TavrodReadinessFailureVerdict, message: string) {
    super(verdict, message)
    this.name = 'TavrodLaunchReadinessError'
  }
}

function gatedReadiness(
  parsed: TavrodReadinessParse,
  expectation: TavrodActivationExpectation,
  label: string
): ServeReadiness {
  const readiness = parsed.state === 'ready' ? parsed.readiness : null
  const verdict = evaluateTavrodActivation(readiness, expectation)
  if (verdict.decision === 'reject') {
    throw new TavrodActiveReadinessError(
      'rejected',
      `${label} failed its readiness check: ${verdict.reason}`
    )
  }
  if (!readiness) {
    throw new TavrodActiveReadinessError(
      'rejected',
      `${label} passed activation without a readiness payload.`
    )
  }
  const coverage = tavrodDaemonCoverageRefusal(readiness)
  if (coverage) {
    throw new TavrodActiveReadinessError('rejected', `${label} ${coverage}`)
  }
  return readiness
}

/** Require PTY self-test coverage, or handshake on platforms that cannot spawn-probe. Older slots without coverage metadata retain the identity-only gate. */
function tavrodDaemonCoverageRefusal(readiness: ServeReadiness): string | null {
  const health = readiness.health
  const coverage = health?.terminalDaemon?.selfTest?.coverage
  if (!health || coverage === undefined || coverage === 'pty-spawn') {
    return null
  }
  if (coverage === 'handshake' && health.platform === 'win32') {
    return null
  }
  return (
    `reported terminal-daemon coverage '${String(coverage)}', which does not prove a PTY can ` +
    `be created on ${health.platform}.`
  )
}

export async function probeActiveTavrodReadiness(
  target: TavrodRemoteExecTarget & { remoteInstallDir: string },
  expectation: TavrodActivationExpectation
): Promise<ServeReadiness> {
  assertActiveTavrodLive(
    await execTavrodRemote(target, tavrodLivenessProbeCommand(target.host, target.remoteInstallDir)),
    expectation
  )
  return activeTavrodReadinessFromOutput(
    target.host,
    await execTavrodRemote(
      target,
      readTavrodReadinessNowCommand(target.host, target.remoteInstallDir)
    ),
    expectation
  )
}

/** Throws unless the liveness probe's answer proves the active slot's process is running. */
export function assertActiveTavrodLive(
  livenessOutput: string,
  expectation: TavrodActivationExpectation
): void {
  const liveness = parseTavrodLiveness(livenessOutput)
  if (liveness === 'DEAD') {
    throw new TavrodActiveReadinessError(
      'exited',
      `tavrod ${expectation.fullVersion} is recorded active but its process has exited.`
    )
  }
  if (liveness === 'NEVER_LAUNCHED') {
    throw new TavrodActiveReadinessError(
      'exited',
      `tavrod ${expectation.fullVersion} is recorded active but was never started from its install directory.`
    )
  }
  if (liveness !== 'LIVE') {
    throw new TavrodActiveReadinessError(
      'unverifiable',
      `tavrod ${expectation.fullVersion} process state is unverifiable.`
    )
  }
}

export function activeTavrodReadinessFromOutput(
  host: RemoteHostPlatform,
  readinessOutput: string,
  expectation: TavrodActivationExpectation
): ServeReadiness {
  return gatedReadiness(
    parseTavrodReadinessWaitOutput(host, readinessOutput),
    expectation,
    'The active tavrod'
  )
}

/** Accept recovery/rollback launches only when they prove the expected build. */
export async function launchTavrodSlotAndAwaitReadiness(
  target: TavrodRemoteExecTarget & {
    readinessTimeoutMs?: number
    sleep?: (ms: number) => Promise<void>
  },
  spec: TavrodLaunchSpec,
  expectation: TavrodActivationExpectation
): Promise<ServeReadiness> {
  const parsed = await launchTavrodAndAwaitReadiness(target, spec)
  try {
    return gatedReadiness(parsed, expectation, `tavrod ${spec.fullVersion}`)
  } catch (error) {
    if (!(error instanceof TavrodActiveReadinessError)) {
      throw error
    }
    const message = await withTavrodLogTail(target, spec.remoteInstallDir, error.message)
    throw new TavrodLaunchReadinessError(error.verdict, message)
  }
}
