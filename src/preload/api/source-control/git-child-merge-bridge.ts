import { ipcRenderer } from 'electron'
import type {
  ChildWorktreeMergePreflightResult,
  ChildWorktreeMergeResult,
  ChildWorktreeMergeStrategy
} from '../../../shared/workspace/review/child-worktree-merge-types'

export const gitChildMergeBridge = {
  inspectChildWorktreeMerge: (args: {
    parentWorktreePath: string
    childWorktreePath: string
    connectionId?: string
  }): Promise<ChildWorktreeMergePreflightResult> =>
    ipcRenderer.invoke('git:inspectChildWorktreeMerge', args),
  mergeChildWorktree: (args: {
    parentWorktreePath: string
    childWorktreePath: string
    strategy?: ChildWorktreeMergeStrategy
    abortOnConflict?: boolean
    commitMessage?: string
    connectionId?: string
  }): Promise<ChildWorktreeMergeResult> => ipcRenderer.invoke('git:mergeChildWorktree', args)
}
