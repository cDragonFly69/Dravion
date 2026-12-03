import type {
  TavroUninstallFinishAction,
  TavroUninstallPlan,
  TavroUninstallRunStepArgs
} from '../../../shared/uninstall/tavro-uninstall-types'

export type TavroUninstallApi = {
  /** Read-only: what the cleanup would change on this machine. */
  getPlan: () => Promise<TavroUninstallPlan>
  /** Runs one step and returns the whole plan with that step's entries updated. */
  runStep: (args: TavroUninstallRunStepArgs) => Promise<TavroUninstallPlan>
  finish: (action: TavroUninstallFinishAction) => Promise<void>
}
