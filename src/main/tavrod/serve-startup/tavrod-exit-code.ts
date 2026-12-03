import { TavrodBindAddressError } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-bind-address'
import { TavrodBundledRuntimeError } from '../runtime-launch/tavrod-bundled-runtime'
import { TavrodInstanceLockError } from '../instance-lock/tavrod-data-root-privacy'
import { ProfileStateAccessError } from '../../persistence/profile-state/access/profile-state-access-error'
import { TAVROD_EXIT_CONFIGURATION } from './tavrod-configuration-exit'
import { SINGLE_INSTANCE_ALREADY_RUNNING_EXIT_CODE } from '../../../shared/app-lifecycle/launch/single-instance-exit-code'
import { TAVROD_EXIT_TERMINALS_NOT_DURABLE } from '../../../shared/remote-runtime/serve-supervisor/serve-supervised-terminal-durability'
import { TavrodTerminalsNotDurableError } from './tavrod-serve-supervision'

export const TAVROD_EXIT_FAILED = 1

export function resolveTavrodExitCode(error: unknown): number {
  // Supervisors wait for an existing holder instead of abandoning the host.
  if (
    error instanceof TavrodInstanceLockError &&
    error.code === 'tavrod_instance_lock_holder_unverifiable'
  ) {
    return SINGLE_INSTANCE_ALREADY_RUNNING_EXIT_CODE
  }
  if (error instanceof TavrodTerminalsNotDurableError) {
    return TAVROD_EXIT_TERMINALS_NOT_DURABLE
  }
  return error instanceof TavrodInstanceLockError ||
    error instanceof TavrodBindAddressError ||
    error instanceof TavrodBundledRuntimeError ||
    error instanceof ProfileStateAccessError
    ? TAVROD_EXIT_CONFIGURATION
    : TAVROD_EXIT_FAILED
}
