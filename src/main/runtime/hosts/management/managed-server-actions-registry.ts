/** Desktop main publishes managed-server actions for runtime RPC; headless hosts without a registry advertise none. */
import type {
  TavrodManagedPastLiveTerminals,
  TavrodManagedCancelStopResult,
  TavrodManagedDeployResult,
  TavrodManagedForgetResult,
  TavrodManagedRecoveryResult,
  TavrodManagedRollbackResult,
  TavrodManagedRuntimeStatus,
  TavrodManagedStopResult
} from '../../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'

export type ManagedServerActions = {
  status: (selector: string) => Promise<TavrodManagedRuntimeStatus>
  update: (
    selector: string,
    force: boolean,
    pastLiveTerminals?: TavrodManagedPastLiveTerminals,
    /** With force, accepts that terminals tavrod runs itself end when the census cannot count them. */
    endInProcessTerminals?: boolean
  ) => Promise<TavrodManagedDeployResult>
  rollback: (selector: string) => Promise<TavrodManagedRollbackResult>
  /** `acceptChangedState` restores the snapshot over state a rejected build changed. */
  recover: (selector: string, acceptChangedState?: boolean) => Promise<TavrodManagedRecoveryResult>
  stop: (selector: string) => Promise<TavrodManagedStopResult>
  cancelStop: (selector: string) => Promise<TavrodManagedCancelStopResult>
  forget: (selector: string) => Promise<TavrodManagedForgetResult>
  /** Forget only while another saved entry still manages the same server. */
  forgetRedundant: (selector: string) => Promise<TavrodManagedForgetResult>
}

let registered: ManagedServerActions | null = null

export function registerManagedServerActions(actions: ManagedServerActions | null): void {
  registered = actions
}

export function getManagedServerActions(): ManagedServerActions | null {
  return registered
}
