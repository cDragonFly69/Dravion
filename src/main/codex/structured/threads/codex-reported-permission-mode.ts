/** Unrecognized policies remain the agent's settings rather than a guessed Tavro mode. */
export function reportedCodexPermissionMode(reply: Record<string, unknown>): string | null {
  const approval = reply.approvalPolicy ?? reply.approval_policy
  const reviewer = reply.approvalsReviewer ?? reply.approvals_reviewer
  const sandbox = reply.sandbox
  const sandboxType =
    typeof sandbox === 'object' && sandbox !== null && 'type' in sandbox ? sandbox.type : sandbox
  const readOnly = sandboxType === 'readOnly' || sandboxType === 'read-only'
  const workspace = sandboxType === 'workspaceWrite' || sandboxType === 'workspace-write'
  const full = sandboxType === 'dangerFullAccess' || sandboxType === 'danger-full-access'
  if (approval === 'on-request' && reviewer === 'user' && readOnly) {
    return 'ask'
  }
  if (approval === 'on-request' && reviewer === 'auto_review' && workspace) {
    return 'auto'
  }
  if (approval === 'never' && reviewer === 'user' && full) {
    return 'full-access'
  }
  if (readOnly) {
    return 'read-only'
  }
  if (full && approval === 'never') {
    return 'full-access'
  }
  // Tavro's Ask is read-only, so a writable workspace is never named Ask: it edits without asking.
  return null
}
