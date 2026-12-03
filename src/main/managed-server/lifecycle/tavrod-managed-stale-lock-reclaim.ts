// Let the active slot gather lock evidence and apply nonce-pinned confirmation; clients only relay it.
import { z } from 'zod'
import { lazyZodSchema } from '../../../shared/schema/lazy-zod-schema'
import { quotePosixShell } from '../../../shared/shell/launch/shell-argument-quoting'
import {
  TAVROD_RECLAIM_STALE_LOCK_FLAG,
  TAVROD_STALE_LOCK_DATA_ROOT_FLAG,
  TAVROD_STALE_LOCK_EXPECT_NONCE_FLAG
} from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-stale-lock-reclaim'
import type {
  TavrodManagedStaleLockReclaimRequest,
  TavrodManagedStaleLockReclaimResult
} from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import {
  TAVROD_LAUNCHER_FILENAME,
  TAVROD_SERVER_ENTRY_FILENAME
} from '../../../shared/remote-runtime/tavrod-distribution/tavrod-artifacts'
import { withTavrodActivationLock } from '../activation/tavrod-activation-lock'
import { readTavrodActivationRecord } from '../activation/tavrod-activation-record-store'
import { followLaunchedServerPort, withManagedTavrodLifecycle } from './tavrod-managed-lifecycle'
import { managedTavrodSlot, resolveLinkedTavrodContext } from './tavrod-managed-runtime-context'
import { selectTavrodSlotRuntimeCommand } from '../install/tavrod-remote-runtime'
import { execTavrodRemote } from '../install/tavrod-remote-runtime-control'
import { tavrodSlotDir, type TavrodSlotOptions } from '../activation/tavrod-recovery-slot'
import { joinRemotePath } from '../../ssh/remote-host/ssh-remote-platform'
import { isSshCommandExitError } from '../../ssh/remote-exec/remote-exec-command'
import { wakeStoppedManagedTavrod } from './tavrod-managed-wake'
import { TAVROD_LOCK_FILE_NAME } from '../../tavrod/instance-lock/tavrod-instance-lock'
import { errorMessage } from '../../../shared/errors/error-message'

const ReclaimStatusSchema = lazyZodSchema(() =>
  z.enum(['none', 'eligible', 'refused', 'reclaimed'])
)

// Unknown newer statuses map to no-answer rather than failing reply parsing.
const ReclaimAnswerSchema = lazyZodSchema(() =>
  z.object({
    status: z.string(),
    lockPath: z.string(),
    message: z.string(),
    evidence: z
      .object({
        pid: z.number(),
        host: z.string(),
        bootId: z.string(),
        currentBootId: z.string(),
        ageMinutes: z.number(),
        nonce: z.string().optional()
      })
      .optional()
  })
)

const RECLAIM_UNSUPPORTED_SENTINEL = 'TAVRO_STALE_LOCK_RECLAIM_UNSUPPORTED'
const RECLAIM_UNPINNED_SENTINEL = 'TAVRO_STALE_LOCK_RECLAIM_UNPINNED'

type ReclaimAnswer = Omit<z.infer<typeof ReclaimAnswerSchema>, 'status'> & {
  status: z.infer<typeof ReclaimStatusSchema>
}

type SlotReclaim =
  | { status: 'answered'; answer: ReclaimAnswer }
  /** Slots without nonce pinning require manual reclamation. */
  | { status: 'unsupported' | 'unpinned' | 'no-answer' | 'busy'; message: string }

export async function runManagedTavrodStaleLockReclaim(
  userDataPath: string,
  selector: string,
  request: TavrodManagedStaleLockReclaimRequest
): Promise<TavrodManagedStaleLockReclaimResult> {
  return await withManagedTavrodLifecycle(
    userDataPath,
    selector,
    async ({ environment, deployment }) => {
      const context = await resolveLinkedTavrodContext(environment, deployment)
      if (context.host.os !== 'linux') {
        return unsupported('This host’s Tavro server has no stale-lock recovery.')
      }
      const slot = managedTavrodSlot(context, deployment.remotePort)
      // Serialize reclamation with launch so wake cannot race lock removal.
      const ran = await withTavrodActivationLock(
        slot,
        () => runOnActiveSlot(slot, request),
        (): SlotReclaim => ({
          status: 'busy',
          message: 'An update, rollback or recovery holds this host; try again when it finishes.'
        })
      )
      if (ran.status === 'unsupported') {
        const lockPath = joinRemotePath(slot.host, slot.userDataDir, TAVROD_LOCK_FILE_NAME)
        return { status: 'unsupported', message: ran.message, lockPath }
      }
      if (ran.status === 'unpinned') {
        return { status: 'unsupported', message: ran.message, reclaimWithoutPin: true }
      }
      if (ran.status !== 'answered') {
        return { status: ran.status, message: ran.message }
      }
      const { answer } = ran
      if (answer.status !== 'reclaimed') {
        return { ...answer, status: answer.status }
      }
      const reclaimed = {
        status: 'reclaimed',
        environmentId: environment.id,
        message: answer.message,
        lockPath: answer.lockPath,
        ...(answer.evidence ? { evidence: answer.evidence } : {})
      } as const
      const notRestarted = await restartAfterReclaim(userDataPath, environment.id, slot)
      return notRestarted ? { ...reclaimed, notRestarted } : reclaimed
    }
  )
}

/** Preserve successful reclamation even if restart fails; return the restart warning. */
async function restartAfterReclaim(
  userDataPath: string,
  environmentId: string,
  slot: TavrodSlotOptions
): Promise<string | null> {
  try {
    const wake = await wakeStoppedManagedTavrod(slot)
    if (wake.outcome !== 'started' && wake.outcome !== 'serving') {
      return wake.outcome === 'recovery-refused'
        ? wake.reason
        : `The lock was cleared, but this host’s Tavro server did not start (${wake.outcome}); reconnect to start it.`
    }
    await followLaunchedServerPort(userDataPath, environmentId)
    return null
  } catch (error) {
    // Still return a result so callers can reconnect and clear stale notes.
    return `The lock was cleared, but this host’s Tavro server did not start: ${errorMessage(error)}`
  }
}

async function runOnActiveSlot(
  slot: TavrodSlotOptions,
  request: TavrodManagedStaleLockReclaimRequest
): Promise<SlotReclaim> {
  // Another client may change the active slot while this one waits for the lock.
  const active = (await readTavrodActivationRecord(slot)).active
  if (!active) {
    return { status: 'unsupported', message: 'This host has no activated Tavro server.' }
  }
  const slotDir = tavrodSlotDir(slot, active)
  const entry = joinRemotePath(slot.host, slotDir, TAVROD_LAUNCHER_FILENAME)
  const bundle = joinRemotePath(slot.host, slotDir, TAVROD_SERVER_ENTRY_FILENAME)
  const confirm = request.yes
    ? ` ${TAVROD_STALE_LOCK_EXPECT_NONCE_FLAG} ${quotePosixShell(request.expectNonce)} --yes`
    : ''
  // Check support first: old slots might start serving or reclaim an unapproved replacement lock.
  const command =
    `if grep -qF -- ${quotePosixShell(TAVROD_STALE_LOCK_EXPECT_NONCE_FLAG)} ${quotePosixShell(bundle)} 2>/dev/null; then ` +
    `${selectTavrodSlotRuntimeCommand(slot.host, slotDir, '')} && ` +
    `"$tavrod_runtime" ${quotePosixShell(entry)} ${TAVROD_RECLAIM_STALE_LOCK_FLAG} ` +
    `${TAVROD_STALE_LOCK_DATA_ROOT_FLAG} ${quotePosixShell(slot.userDataDir)} --json${confirm}; ` +
    `elif grep -qF -- ${quotePosixShell(TAVROD_RECLAIM_STALE_LOCK_FLAG)} ${quotePosixShell(bundle)} 2>/dev/null; then ` +
    `echo ${RECLAIM_UNPINNED_SENTINEL}; else echo ${RECLAIM_UNSUPPORTED_SENTINEL}; fi`
  let output: string
  try {
    output = await execTavrodRemote(slot, command)
  } catch (error) {
    // Non-reclaimed outcomes exit nonzero but still print structured replies.
    if (!isSshCommandExitError(error)) {
      throw error
    }
    output = error.stdout
  }
  const lines = output.split('\n').map((line) => line.trim())
  if (lines.includes(RECLAIM_UNSUPPORTED_SENTINEL)) {
    return unsupported('This host’s Tavro server predates the stale-lock recovery.')
  }
  if (lines.includes(RECLAIM_UNPINNED_SENTINEL)) {
    return {
      status: 'unpinned',
      message: 'This host’s Tavro server is too old for Tavro to clear the lock from here.'
    }
  }
  const answer = parseReclaimAnswer(output)
  return answer
    ? { status: 'answered', answer }
    : {
        status: 'no-answer',
        message:
          'This host’s Tavro server gave no answer Tavro understands to the stale-lock check.'
      }
}

function parseReclaimAnswer(output: string): ReclaimAnswer | null {
  const line = output
    .trim()
    .split('\n')
    .findLast((candidate) => candidate.trim().startsWith('{'))
  if (!line) {
    return null
  }
  try {
    const parsed = ReclaimAnswerSchema.safeParse(JSON.parse(line))
    const status = ReclaimStatusSchema.safeParse(parsed.data?.status)
    return parsed.success && status.success ? { ...parsed.data, status: status.data } : null
  } catch {
    return null
  }
}

function unsupported(message: string): { status: 'unsupported'; message: string } {
  return { status: 'unsupported', message }
}
