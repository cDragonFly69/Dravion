import { TavrodWindowsLaunchFailedError } from '../install/tavrod-remote-launch-windows'
import { TavrodLaunchReadinessError } from './tavrod-active-readiness'

/** A launch that ended a run: it never became ready, or the host reported it could not start. */
export function isTavrodLaunchFailure(error: unknown): error is Error {
  return (
    error instanceof TavrodLaunchReadinessError || error instanceof TavrodWindowsLaunchFailedError
  )
}

/** Only a readiness failure had a running tavrod, whose death the next tavrod will report. */
export function tavrodLaunchFailureRanProcess(error: Error): boolean {
  return error instanceof TavrodLaunchReadinessError
}
