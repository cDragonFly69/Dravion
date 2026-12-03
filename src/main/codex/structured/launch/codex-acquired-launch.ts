import type { CodexStructuredLaunch } from '../session-lifecycle/codex-structured-session-state'
import { launchPreparationFailure } from '../../../native-chat/agent-session-wire/providers/structured-agent-session-adapter-errors'

/** Runtime metadata follows the admitted selection, after acquisition applies pending model changes. */
export async function prepareCodexAcquiredLaunch(
  resolved: CodexStructuredLaunch,
  options: Readonly<Record<string, string>> | undefined
): Promise<CodexStructuredLaunch> {
  const { model: _savedNextModel, ...settings } = resolved
  const selected =
    resolved.modelProvider || options === undefined
      ? resolved
      : { ...settings, ...(options.model ? { model: options.model } : {}) }
  if (!selected.prepareRuntimeArgs) {
    return selected
  }
  const args = await selected.prepareRuntimeArgs(selected.model).catch((error: unknown) => {
    throw launchPreparationFailure(error)
  })
  return { ...selected, args }
}
