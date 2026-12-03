import { withCcSwitchClaudeLaunch } from '../../cc-switch/cc-switch-claude-launch'
import { managedClaudeEnvironment } from '../../network/managed/claude-network-environment'
import type { ClaudeStreamJsonLaunch } from '../claude-stream-json-connection'
import { withoutRejectedClaudeApiKey } from '../configuration/claude-rejected-api-key'
import { withoutInheritedClaudeConfigDir } from '../structured/launch/claude-config-dir-pin'
import type { ClaudeStructuredSdkOptions } from '../structured/launch/claude-structured-launch-resolution'
import { buildClaudeChildProcessEnv } from './claude-child-process-environment'

export async function resolveClaudeStreamJsonLaunchOptions(
  launch: ClaudeStreamJsonLaunch
): Promise<{ options: ClaudeStructuredSdkOptions; env: Record<string, string> }> {
  // Always scrub ambient auth; only the launch environment may pin CLAUDE_CONFIG_DIR.
  const env = await withoutRejectedClaudeApiKey(
    buildClaudeChildProcessEnv(launch.env, {
      inheritedEnv: withoutInheritedClaudeConfigDir(process.env),
      envToDelete: launch.envToDelete
    })
  )
  const settingsArg = launch.options.extraArgs?.settings
  const launchSettings = {
    cwd: launch.cwd,
    args: settingsArg
      ? [...(launch.prefixArgs ?? []), '--settings', settingsArg]
      : launch.prefixArgs,
    settings: launch.options.settings
  }
  const providerEnv = launch.ccSwitch
    ? withCcSwitchClaudeLaunch(env, launch.ccSwitch, launchSettings)
    : env
  const networkEnv = managedClaudeEnvironment(providerEnv, launchSettings)
  const { model: _model, ...otherArgs } = launch.options.extraArgs ?? {}
  return {
    options: launch.ccSwitch
      ? { ...launch.options, model: launch.ccSwitch.route.model, extraArgs: otherArgs }
      : launch.options,
    env: networkEnv
  }
}
