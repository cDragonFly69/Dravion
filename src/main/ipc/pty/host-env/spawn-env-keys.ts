import { TAVRO_AGENT_SESSION_ID_ENV } from '../../../../shared/agent-session/lifecycle/launch/agent-session-caller-env'
import { CLAUDE_HOOK_PLUGIN_DIR_ENV } from '../../../../shared/agent-hook-listener/providers/claude/claude-hook-plugin'
import { TAVRO_STRUCTURED_SESSION_ENV } from '../../../../shared/agent-launch/environment/structured-session-marker'
import {
  TAVRO_SCRUB_SAFE_LAUNCH_ENV,
  TAVRO_SCRUB_SAFE_PANE_ENV
} from '../../../../shared/agent-hook-listener/transport/agent-hook-scrub-safe-env'

export const AGENT_HOOK_RUNTIME_ENV_KEYS = [
  'TAVRO_AGENT_HOOK_PORT',
  'TAVRO_AGENT_HOOK_TOKEN',
  'TAVRO_AGENT_HOOK_ENV',
  'TAVRO_AGENT_HOOK_VERSION',
  'TAVRO_AGENT_HOOK_TRANSPORT',
  'TAVRO_AGENT_HOOK_ENDPOINT',
  CLAUDE_HOOK_PLUGIN_DIR_ENV,
  // Remove the reverted inherited path still present in older PTYs (#2778).
  'TAVRO_CLAUDE_AGENT_STATUS_SETTINGS'
] as const

export const AGENT_PANE_HOOK_ENV_KEYS = [
  'TAVRO_PANE_KEY',
  'TAVRO_TAB_ID',
  'TAVRO_WORKTREE_ID',
  'TAVRO_AGENT_LAUNCH_TOKEN',
  TAVRO_SCRUB_SAFE_PANE_ENV,
  TAVRO_SCRUB_SAFE_LAUNCH_ENV,
  ...AGENT_HOOK_RUNTIME_ENV_KEYS
] as const

// Inherited structured-session IDs would make every pane claim the parent orchestration caller.
export const TAVRO_AGENT_SESSION_CALLER_ENV_KEYS = [
  TAVRO_AGENT_SESSION_ID_ENV,
  TAVRO_STRUCTURED_SESSION_ENV
] as const
