import { useAppStore } from '@/store/index'
import {
  agentLaunchCodeModeRequiresMaterialization,
  deriveDraftWorkspaceSlugFromMessage,
  validateChildWorkspaceParent,
  type AgentLaunchCodeMode
} from '../../../../../shared/workspace/creation/agent-launch-code-mode'
import {
  pendingCreationChatDraftScopeKey,
  type WorktreeCreationRequest
} from '@/lib/workspace/creation/pending-worktree-creation'
import { materializeDraftWorktreeCreation } from '@/lib/workspace/creation/worktree-creation-flow'
import { resolveDraftRepoWorktrees } from '@/lib/workspace/creation/draft-agent-session-flow'
import { activateAndRevealWorktree } from '@/lib/workspace/activation/worktree-activation'
import { adoptAgentSessionLaunchVerdict } from '@/lib/agent-session/launch/routing/agent-session-launch-plan'
import { beginStructuredAgentSessionProvisionalLaunch } from '@/lib/agent-session/structured-agent-session-provisional-tab'
import { captureNativeChatComposerFocusIntent } from '@/components/native-chat/composer/focus/native-chat-composer-focus-intent'
import { holdNativeChatStagedInput } from '@/components/native-chat/drafts/native-chat-draft-attachment-staging'
import { updateNativeChatComposerDraft } from '@/components/native-chat/drafts/native-chat-composer-draft-store'
import { promptTextContent } from '@/components/native-chat/composer/editor/native-chat-prompt-document-text'
import type { NativeChatComposerImageAttachment } from '@/components/native-chat/attachments/chips/native-chat-image-attachment'
import type { AgentJournalSkillRef } from '../../../../../shared/agent-session/journal/agent-session-journal-types'
import { translate } from '@/i18n/i18n'
import { toast } from 'sonner'

export type DraftAgentSubmitPayload = {
  text: string
  attachments: readonly NativeChatComposerImageAttachment[]
  skills?: readonly AgentJournalSkillRef[]
}

/** Open a structured session directly in an existing workspace (used by shared/join modes). */
export async function launchInExistingWorkspaceFromDraft(
  creationId: string,
  payload?: DraftAgentSubmitPayload
): Promise<boolean> {
  const store = useAppStore.getState()
  const entry = store.pendingWorktreeCreations[creationId]
  if (!entry || entry.status !== 'draft' || !entry.request.agent) {
    return false
  }
  const executionHostId = entry.request.executionHostId ?? 'local'
  const repoWorktrees = resolveDraftRepoWorktrees(entry.request.repoId, executionHostId)
  const targetId =
    entry.codeMode === 'current-workspace'
      ? (repoWorktrees.find((wt) => wt.id === store.activeWorktreeId)?.id ?? entry.targetWorktreeId)
      : entry.targetWorktreeId
  const target = repoWorktrees.find((wt) => wt.id === targetId)
  if (!target) {
    toast.error(
      translate(
        'auto.lib.draftAgentSession.missingTargetWorkspace',
        'Selected workspace is no longer available.'
      )
    )
    return false
  }

  const promptAttachments = payload?.attachments.map(({ path, connectionId }) => ({
    path,
    previewUri: '',
    ...(connectionId ? { connectionId } : {})
  }))

  const hasInitialMessage =
    Boolean(payload?.text.trim()) ||
    Boolean(promptAttachments?.length) ||
    Boolean(payload?.skills?.length)

  const chatOptions =
    entry.request.launchInputs?.chatSessionOptions ?? entry.request.launchInputs?.sessionOptions
  const plan = adoptAgentSessionLaunchVerdict({
    route: 'structured-native-chat',
    requestedSurface: 'chat',
    requestId: creationId,
    agent: entry.request.agent,
    ...(chatOptions ? { chatLaunchOptions: chatOptions } : {}),
    ...(hasInitialMessage && payload
      ? {
          prompt: payload.text,
          promptDelivery: 'auto-submit' as const,
          ...(promptAttachments?.length ? { promptAttachments } : {}),
          ...(payload.skills?.length ? { promptSkills: [...payload.skills] } : {})
        }
      : {}),
    executionHostId
  })

  // Clear the temporary local draft before revealing the real workspace so no orphan row remains.
  store.removePendingWorktreeCreation(creationId, { cleanupVm: false })
  await activateAndRevealWorktree(target.id)

  beginStructuredAgentSessionProvisionalLaunch({
    plan,
    hooks: {},
    target: { worktreeId: target.id, executionHostId },
    focusIntent: captureNativeChatComposerFocusIntent(),
    activate: true
  })

  return true
}

/** Single-flight first-send handler for a draft session: either joins existing workspace or materializes on demand. */
export function submitDraftAgentSessionMessage(
  creationId: string,
  payload: DraftAgentSubmitPayload
): boolean {
  const store = useAppStore.getState()
  const entry = store.pendingWorktreeCreations[creationId]
  if (!entry || entry.status !== 'draft' || !entry.request.agent) {
    return false
  }

  const codeMode: AgentLaunchCodeMode = entry.codeMode ?? 'new-independent-task'
  if (!agentLaunchCodeModeRequiresMaterialization(codeMode)) {
    void launchInExistingWorkspaceFromDraft(creationId, payload)
    return true
  }

  const executionHostId = entry.request.executionHostId ?? 'local'
  let nextRequest: WorktreeCreationRequest = { ...entry.request }

  // Re-validate child parent immediately before creating a child worktree.
  if (codeMode === 'new-child-workspace') {
    const repoWorktrees = resolveDraftRepoWorktrees(entry.request.repoId, executionHostId)
    const parent = repoWorktrees.find((wt) => wt.id === entry.request.parentWorktreeId)
    if (!parent) {
      toast.error(
        translate(
          'auto.lib.draftAgentSession.missingParentWorkspace',
          'Parent workspace is unavailable. Pick another parent or switch to an independent task.'
        )
      )
      return false
    }
    const validation = validateChildWorkspaceParent({
      childRepoId: entry.request.repoId,
      childHostId: executionHostId,
      parent
    })
    if (!validation.ok) {
      toast.error(
        translate(
          'auto.lib.draftAgentSession.invalidParentWorkspace',
          'Parent workspace cannot be branched from right now.'
        )
      )
      return false
    }
    nextRequest = {
      ...nextRequest,
      parentWorktreeId: parent.id,
      baseBranch: validation.baseBranch,
      compareBaseRef: validation.compareBaseRef
    }
  }

  // Derive a clean branch slug + display title from the first prompt when no custom name was entered.
  if (nextRequest.nameWasGenerated) {
    const derived = deriveDraftWorkspaceSlugFromMessage(payload.text, nextRequest.name)
    nextRequest = {
      ...nextRequest,
      name: derived.name,
      displayName: derived.displayName,
      nameWasGenerated: !derived.fromMessage
    }
  }

  holdNativeChatStagedInput(pendingCreationChatDraftScopeKey(creationId), {
    text: payload.text,
    attachments: payload.attachments
  })

  store.updatePendingWorktreeCreation(creationId, {
    heldChatMessage: payload.text,
    heldChatAttachments: payload.attachments.map(({ id, path, connectionId }) => ({
      id,
      path,
      ...(connectionId ? { connectionId } : {})
    })),
    heldChatSkills: payload.skills
  })

  // Atomically transition draft -> creating and invoke existing worktree materialization.
  const started = materializeDraftWorktreeCreation(creationId, nextRequest)
  if (!started) {
    updateNativeChatComposerDraft(
      pendingCreationChatDraftScopeKey(creationId),
      { text: payload.text, document: promptTextContent(payload.text) },
      'immediate'
    )
  }
  return started
}
