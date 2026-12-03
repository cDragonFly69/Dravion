import { ipcRenderer } from 'electron'
import type {
  TavroUninstallFinishAction,
  TavroUninstallPlan,
  TavroUninstallRunStepArgs
} from '../../../shared/uninstall/tavro-uninstall-types'
import type { PreloadApi } from '../../api-types'

export const tavroUninstallApi = {
  getPlan: (): Promise<TavroUninstallPlan> => ipcRenderer.invoke('tavroUninstall:getPlan'),
  runStep: (args: TavroUninstallRunStepArgs): Promise<TavroUninstallPlan> =>
    ipcRenderer.invoke('tavroUninstall:runStep', args),
  finish: (action: TavroUninstallFinishAction): Promise<void> =>
    ipcRenderer.invoke('tavroUninstall:finish', action)
} satisfies PreloadApi['tavroUninstall']
