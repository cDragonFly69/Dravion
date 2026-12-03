import { translate } from '@/i18n/i18n'
import { toast } from 'sonner'
import type { CodeServerState } from '../../../../shared/code-workbench/code-server-api'

export function showCodeDraftWarning(
  state: Pick<CodeServerState, 'dirtyCount' | 'dirtyFiles'>,
  knownDraftMessage: string,
  t = translate
): void {
  const details = describeCodeDrafts(state, t)
  toast.error(
    state.dirtyCount === null ? details : knownDraftMessage,
    state.dirtyCount === null ? undefined : { description: details }
  )
}

export function describeCodeDrafts(
  state: Pick<CodeServerState, 'dirtyCount' | 'dirtyFiles'>,
  t = translate
): string {
  if (state.dirtyCount === null) {
    return t(
      'codeMode.unknownDrafts',
      'Tavro cannot read the editor’s save status because its internal connection is unavailable. This does not mean there are unsaved files. No account or network setup is needed.'
    )
  }
  if (state.dirtyCount === 0) {
    return ''
  }
  const files = state.dirtyFiles ?? []
  const remaining = state.dirtyCount - files.length
  return [
    ...files,
    ...(remaining > 0
      ? [t('codeMode.moreUnsaved', '{{total}} more unsaved editor(s)', { total: remaining })]
      : [])
  ].join('\n')
}
