import type { TavrodManagedRefusal } from './tavrod-managed-runtime'
import type { TavrodDaemonRetirementVerdict } from './tavrod-stop-request'

export type TavrodDecommissionResult =
  | {
      outcome: 'decommissioned'
      version: string
      /** The daemon's fate: `retired`, or kept with its terminals (`live`/`unverifiable`). */
      retirement: TavrodDaemonRetirementVerdict
    }
  | TavrodManagedRefusal
