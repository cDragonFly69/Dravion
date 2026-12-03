import { errorMessage } from '../../../shared/errors/error-message'
import {
  TavrodPreflightUnansweredError,
  preflightInstalledTavrod
} from '../install/tavrod-remote-preflight'

type TavrodCandidatePreflightFailure = {
  // A failed preflight is remembered as host incompatibility; an unanswered one is retried next connect.
  code: 'tavrod_candidate_preflight_failed' | 'tavrod_candidate_preflight_unanswered'
  failure: string
}

/** Preflight before any stop; asked to, the candidate also names the daemon generations under the served data root. */
export async function preflightTavrodCandidate(
  options: Omit<Parameters<typeof preflightInstalledTavrod>[0], 'probeDaemonsUnder'> & {
    userDataDir: string
  },
  probeDaemons: boolean
): Promise<
  { hostDaemonProtocols: readonly number[] | undefined } | TavrodCandidatePreflightFailure
> {
  try {
    const answer = await preflightInstalledTavrod({
      ...options,
      ...(probeDaemons ? { probeDaemonsUnder: options.userDataDir } : {})
    })
    return { hostDaemonProtocols: answer.liveDaemonProtocols ?? undefined }
  } catch (error) {
    options.signal?.throwIfAborted()
    return {
      code:
        error instanceof TavrodPreflightUnansweredError
          ? 'tavrod_candidate_preflight_unanswered'
          : 'tavrod_candidate_preflight_failed',
      failure: `Candidate profile preflight failed; the incumbent was not stopped: ${errorMessage(error)}`
    }
  }
}
