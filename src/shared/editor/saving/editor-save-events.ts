export const TAVRO_EDITOR_SAVE_DIRTY_FILES_EVENT = 'tavro:editor-save-dirty-files'
export const TAVRO_EDITOR_PREPARE_HOT_EXIT_EVENT = 'tavro:editor-prepare-hot-exit'

export type EditorSaveDirtyFilesDetail = {
  claim: () => void
  resolve: () => void
  reject: (message: string) => void
}

export type EditorPrepareHotExitDetail = EditorSaveDirtyFilesDetail
