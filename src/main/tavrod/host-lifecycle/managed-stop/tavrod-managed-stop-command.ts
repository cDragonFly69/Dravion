// Exit 0 means JSON was printed; read its outcome. Exit 64 is invalid input, 1 is failure without exit proof.
import {
  TAVROD_CANCEL_MANAGED_STOP_FLAG,
  TAVROD_COMPLETE_MANAGED_STOP_FLAG,
  TAVROD_MANAGED_STOP_REQUEST_FILE_FLAG,
  TavrodManagedStopRequestSchema,
  type TavrodManagedStopCancellation,
  type TavrodManagedStopCompletion,
  type TavrodManagedStopRequest
} from '../../../../shared/remote-runtime/tavrod-lifecycle/tavrod-stop-request'
import { cancelTavrodManagedStop } from './tavrod-managed-stop-cancellation'
import { readTavrodCompletedStopReceipt } from './tavrod-completed-stop-receipt'
import { readTavrodManagedStopRequest } from './tavrod-managed-stop-request'
import { ZodError } from 'zod'
import {
  completeTavrodManagedStop,
  type TavrodManagedStopCompletionOptions
} from './tavrod-managed-stop-completion'

export async function runTavrodManagedStopCommand(
  argv: readonly string[],
  options: TavrodManagedStopCompletionOptions = {}
): Promise<TavrodManagedStopCompletion> {
  const request = parseRequestArgument(argv, TAVROD_COMPLETE_MANAGED_STOP_FLAG)
  const verdict = await completeTavrodManagedStop(request, options)
  const retirement =
    verdict === 'exited' && request.retireIdleDaemon
      ? readTavrodCompletedStopReceipt(request)?.retirement
      : undefined
  const completion: TavrodManagedStopCompletion = {
    ...request,
    kind: 'tavrod_managed_stop_completion',
    verdict,
    receiptPersisted: verdict === 'exited',
    ...(retirement ? { retirement } : {})
  }
  process.stdout.write(`${JSON.stringify(completion)}\n`)
  return completion
}

export function runTavrodManagedStopCancelCommand(
  argv: readonly string[]
): TavrodManagedStopCancellation {
  const request = parseRequestArgument(argv, TAVROD_CANCEL_MANAGED_STOP_FLAG)
  const cancellation: TavrodManagedStopCancellation = {
    ...request,
    kind: 'tavrod_managed_stop_cancellation',
    outcome: cancelTavrodManagedStop(request)
  }
  process.stdout.write(`${JSON.stringify(cancellation)}\n`)
  return cancellation
}

function parseRequestArgument(argv: readonly string[], flag: string): TavrodManagedStopRequest {
  if (argv[0] !== flag) {
    throw new Error('tavrod_managed_stop_invalid_arguments')
  }
  if (argv[1] === TAVROD_MANAGED_STOP_REQUEST_FILE_FLAG) {
    if (argv.length !== 3 || !argv[2]) {
      throw new Error('tavrod_managed_stop_invalid_arguments')
    }
    return readTavrodManagedStopRequest(argv[2])
  }
  if (argv.length !== 2 || !argv[1]) {
    throw new Error('tavrod_managed_stop_invalid_arguments')
  }
  return TavrodManagedStopRequestSchema.parse(JSON.parse(argv[1]))
}

export const TAVROD_MANAGED_STOP_EXIT_VERDICT = 0
export const TAVROD_MANAGED_STOP_EXIT_FAILED = 1
export const TAVROD_MANAGED_STOP_EXIT_USAGE = 64

export async function runTavrodManagedStopCommandAndExit(argv: readonly string[]): Promise<void> {
  let code = TAVROD_MANAGED_STOP_EXIT_VERDICT
  try {
    if (argv[0] === TAVROD_CANCEL_MANAGED_STOP_FLAG) {
      runTavrodManagedStopCancelCommand(argv)
    } else {
      await runTavrodManagedStopCommand(argv)
    }
  } catch (error) {
    console.error('tavrod: managed stop failed:', error)
    code =
      error instanceof ZodError ||
      error instanceof SyntaxError ||
      (error instanceof Error && error.message === 'tavrod_managed_stop_invalid_arguments')
        ? TAVROD_MANAGED_STOP_EXIT_USAGE
        : TAVROD_MANAGED_STOP_EXIT_FAILED
  }
  // Drain stdout before exit: callers read the result to EOF.
  process.stdout.write('', () => process.exit(code))
}
