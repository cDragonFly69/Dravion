import { useCallback, useEffect } from 'react'
import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import { useConfirmationDialog } from '@/components/dismiss/confirmation/confirmation-dialog-context'
import { registerWindowCloseGuard } from '@/app-shell/shutdown/window-close-request-coordinator'
import { useCodeMode, type CodeProjectSession } from './code-project-session'
import { describeCodeDrafts, showCodeDraftWarning } from './code-draft-feedback'

export function useCodeProjectGuards(
  session: CodeProjectSession,
  url: string | null,
  recover?: () => Promise<void>
): () => Promise<void> {
  const t = useTranslate()
  const confirm = useConfirmationDialog()
  const confirmRecovery = useCallback(async () => {
    if (!recover || useCodeMode.getState().switchingProject) {
      return
    }
    const accepted = await confirm({
      title: t('codeMode.recoverTitle', 'Restart Code in this folder?'),
      description: t(
        'codeMode.recoverDescription',
        'The editor’s internal connection is unavailable; its save status is unknown. Restarting reopens this folder and saved backups. If you have edited files, save them in the editor first: changes without a backup may be lost.'
      ),
      confirmLabel: t('codeMode.recover', 'Restart Code'),
      initialFocus: 'cancel'
    })
    if (accepted && useCodeMode.getState().session?.id === session.id) {
      await recover()
    }
  }, [confirm, recover, session.id, t])
  useEffect(() => {
    const protectDraft = (): boolean => {
      if (useCodeMode.getState().dirtyCount === 0) {
        return true
      }
      useCodeMode.setState({ visible: true })
      showCodeDraftWarning(
        useCodeMode.getState(),
        t('codeMode.unsavedClose', 'Save or revert your Code mode edits before closing Tavro.'),
        t
      )
      return false
    }
    const stop = registerWindowCloseGuard(async () => {
      if (session.executionHostId !== 'local' || !window.api.codeServer || !url) {
        return protectDraft()
      }
      const state = useCodeMode.getState()
      if (state.dirtyCount === null) {
        useCodeMode.setState({ visible: true })
        if (state.phase === 'unresponsive' || state.phase === 'failed') {
          await confirmRecovery()
        } else {
          toast.error(
            t(
              'codeMode.checkingSaveState',
              'Code is starting. Wait for the editor to report its save status.'
            )
          )
        }
        return false
      }
      try {
        const savedState = await window.api.codeServer.command(session.id, {
          kind: 'settleAutoSave'
        })
        if (useCodeMode.getState().session?.id !== session.id) {
          return false
        }
        if (savedState.dirtyCount !== null && savedState.dirtyCount > 0) {
          useCodeMode.setState({ visible: true })
          const accepted = await confirm({
            title: t('codeMode.saveBeforeClose', 'Save {{total}} file(s) before closing?', {
              total: savedState.dirtyCount
            }),
            description: describeCodeDrafts(savedState, t),
            descriptionClassName: 'whitespace-pre-line break-all max-h-64 overflow-auto',
            confirmLabel: t('codeMode.saveAndClose', 'Save all and close'),
            cancelLabel: t('codeMode.keepEditing', 'Keep editing'),
            initialFocus: 'cancel'
          })
          if (!accepted || useCodeMode.getState().session?.id !== session.id) {
            return false
          }
          await window.api.codeServer.command(session.id, { kind: 'saveAll' })
        }
        await window.api.codeServer.command(session.id, { kind: 'assertClean' })
        return true
      } catch (error) {
        useCodeMode.setState({ visible: true })
        toast.error(error instanceof Error ? error.message : String(error))
        return false
      }
    })
    const beforeUnload = (event: BeforeUnloadEvent): void => {
      if (!protectDraft()) {
        event.preventDefault()
        event.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', beforeUnload)
    return () => {
      stop()
      window.removeEventListener('beforeunload', beforeUnload)
    }
  }, [t, confirm, confirmRecovery, session.id, session.executionHostId, url])
  return confirmRecovery
}
