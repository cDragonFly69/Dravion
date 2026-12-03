/** Stop files reach only the watching tavrod; signals from stale PID records could stop an unrelated reused process. */
import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import { openEnum } from '../../validation/zod-salvage'

/** Plain request in the slot directory: the same graceful stop as SIGTERM. */
export const TAVROD_STOP_REQUEST_FILENAME = '.tavrod-stop-request'
/** Prefix of an instance-bound request in the data root; older listeners never match it. */
export const TAVROD_MANAGED_STOP_REQUEST_PREFIX = '.tavrod-managed-stop-request'
export const TAVROD_MANAGED_STOP_REQUEST_MAX_BYTES = 32 * 1024
export const TAVROD_STOP_RECEIPTS_DIRNAME = 'tavrod-stop-receipts'
export const TAVROD_COMPLETE_MANAGED_STOP_FLAG = '--complete-managed-stop'
/** Names a staged request file instead of inline JSON; Windows hosts never put the JSON on argv. */
export const TAVROD_MANAGED_STOP_REQUEST_FILE_FLAG = '--request-file'

/** One tavrod process: its PID, start time, and the instance lock record it published. */
export const TavrodManagedStopInstanceSchema = lazyZodSchema(() =>
  z.object({
    pid: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    startedAtMs: z.number().finite().nonnegative().nullable(),
    /** Linux only, copied from the lock; older clients omit it and older slots drop it. */
    linuxStartTicks: z.string().regex(/^\d+$/).max(32).optional().catch(undefined),
    bootId: z.string().min(1).max(255).optional().catch(undefined),
    nonce: z.string().min(1).max(255),
    lockPath: z.string().min(1).max(4096)
  })
)

// Older slots drop newer optional request fields rather than refuse the stop.
export const TavrodManagedStopRequestSchema = lazyZodSchema(() =>
  z.object({
    schemaVersion: z.literal(1),
    transactionId: z.uuid(),
    version: z.string().min(1).max(255),
    runtimeId: z.string().min(1).max(255),
    instance: TavrodManagedStopInstanceSchema,
    /** Best effort: also retire the terminal daemon if it is provably idle. Never blocks the stop. */
    retireIdleDaemon: z.literal(true).optional()
  })
)

export type TavrodManagedStopInstance = z.infer<typeof TavrodManagedStopInstanceSchema>
export type TavrodManagedStopRequest = z.infer<typeof TavrodManagedStopRequestSchema>

/** Equality key for a request; omits the incarnation, which an older client recovering it drops. */
export function tavrodManagedStopRequestKey(request: TavrodManagedStopRequest): string {
  const { instance, ...rest } = TavrodManagedStopRequestSchema.parse(request)
  const { linuxStartTicks: _ticks, bootId: _bootId, ...bound } = instance
  return JSON.stringify({ ...rest, instance: bound })
}
/** What a stopping tavrod must match before a managed request may stop it. */
export type TavrodManagedStopContext = Omit<
  TavrodManagedStopRequest,
  'schemaVersion' | 'transactionId'
>

const STOP_VERDICTS = ['live', 'unverifiable', 'exited'] as const
const RETIREMENT_VERDICTS = ['retired', 'live', 'unverifiable'] as const

/** The execution host's verdict; `exited` only on proof, never on silence. */
export const TavrodManagedStopVerdictSchema = lazyZodSchema(() => z.enum(STOP_VERDICTS))

/** `retired` only when the daemon accepted; a busy daemon stays up and keeps its terminals. */
export const TavrodDaemonRetirementVerdictSchema = lazyZodSchema(() => z.enum(RETIREMENT_VERDICTS))

// Read by clients older than the slot that printed them: unknown fields and arms degrade.
export const TavrodManagedStopCompletionSchema = lazyZodSchema(() =>
  z.object({
    ...TavrodManagedStopRequestSchema.shape,
    kind: z.literal('tavrod_managed_stop_completion'),
    verdict: openEnum(STOP_VERDICTS, 'unverifiable'),
    receiptPersisted: z.boolean(),
    /** For a request that asked to retire the daemon, the outcome its receipt recorded. */
    retirement: openEnum(RETIREMENT_VERDICTS, 'unverifiable').optional()
  })
)

/** What the stopping tavrod observed about its daemon, written before it exits. */
export const TavrodDaemonRetirementRecordSchema = lazyZodSchema(() =>
  z.strictObject({
    schemaVersion: z.literal(1),
    kind: z.literal('tavrod_managed_stop_retirement'),
    request: TavrodManagedStopRequestSchema,
    retirement: TavrodDaemonRetirementVerdictSchema,
    liveSessions: z.number().int().nonnegative().nullable(),
    reason: z.string().max(4096).nullable()
  })
)

export const TavrodCompletedStopReceiptSchema = lazyZodSchema(() =>
  z.strictObject({
    schemaVersion: z.literal(1),
    kind: z.literal('tavrod_managed_stop_completed'),
    request: TavrodManagedStopRequestSchema,
    exitedAt: z.iso.datetime({ offset: true }),
    /** Present only when the request asked to retire the daemon. */
    retirement: TavrodDaemonRetirementVerdictSchema.optional()
  })
)

export type TavrodManagedStopVerdict = z.infer<typeof TavrodManagedStopVerdictSchema>
export type TavrodManagedStopCompletion = z.infer<typeof TavrodManagedStopCompletionSchema>
export type TavrodCompletedStopReceipt = z.infer<typeof TavrodCompletedStopReceiptSchema>
export type TavrodDaemonRetirementVerdict = z.infer<typeof TavrodDaemonRetirementVerdictSchema>
export type TavrodDaemonRetirementRecord = z.infer<typeof TavrodDaemonRetirementRecordSchema>

export const TAVROD_CANCEL_MANAGED_STOP_FLAG = '--cancel-managed-stop'
/** Readiness `health.stopRequests`: this build consumes stop files and both commands above. */
export const TAVROD_STOP_REQUESTS_CAPABILITY = 1

/** Exclusive per-transaction creation ensures only tavrod dispatch or client cancellation can win. */
export const TavrodManagedStopDecisionSchema = lazyZodSchema(() =>
  z.strictObject({
    schemaVersion: z.literal(1),
    kind: z.literal('tavrod_managed_stop_decision'),
    request: TavrodManagedStopRequestSchema,
    decision: z.enum(['dispatched', 'canceled'])
  })
)

/** `dispatched` means tavrod already acted on the request; the caller must await its exit. */
export const TavrodManagedStopCancellationSchema = lazyZodSchema(() =>
  z.object({
    ...TavrodManagedStopRequestSchema.shape,
    kind: z.literal('tavrod_managed_stop_cancellation'),
    // Unknown degrades to `dispatched`: the caller then awaits exit rather than assume a cancel.
    outcome: openEnum(['canceled', 'dispatched'], 'dispatched')
  })
)

export type TavrodManagedStopDecision = z.infer<typeof TavrodManagedStopDecisionSchema>
export type TavrodManagedStopCancellation = z.infer<typeof TavrodManagedStopCancellationSchema>
