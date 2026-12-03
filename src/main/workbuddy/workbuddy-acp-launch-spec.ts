import type { AcpLaunchSpec } from '../acp/launch/acp-launch-contract'
import { directoryAccountBinding } from '../acp/launch/acp-account-binding'
import { deliverCodeBuddyInstructions } from '../acp/launch/acp-instructions'
import { parseClaudeResumeArgs } from '../claude/claude-cli-conversations'
import { resolveWorkBuddyLaunch, workBuddyConfigDirectory } from './workbuddy-launch'
import { WORKBUDDY_ACP_DIALECT } from './workbuddy-dialect'

const account = directoryAccountBinding('WORKBUDDY_CONFIG_DIR', workBuddyConfigDirectory)

export const WORKBUDDY_LAUNCH_SPEC: AcpLaunchSpec = {
  agent: 'workbuddy',
  command: 'workbuddy',
  resolveCommand: resolveWorkBuddyLaunch,
  supportedPlatforms: ['darwin', 'linux', 'win32'],
  args: () => ['--acp', '--serve', '--host', '127.0.0.1', '--port', '0', '--auth', 'password'],
  env: {},
  scrubEnvironment: (env, inherited) =>
    Object.keys({ ...inherited, ...env }).filter(
      (key) =>
        key.startsWith('CODEBUDDY_SIDECAR_') ||
        (key.startsWith('CODEBUDDY_GATEWAY_') &&
          ![
            'CODEBUDDY_GATEWAY_AUTH',
            'CODEBUDDY_GATEWAY_PASSWORD',
            'CODEBUDDY_GATEWAY_BASE_PATH'
          ].includes(key)) ||
        key.startsWith('ACC_PRODUCT_CONFIG') ||
        [
          'CODEBUDDY_RUNTIME_INSTANCE_ID',
          'CODEBUDDY_OWNER_KEY',
          'SERVER__PORT',
          'SERVER__HOST'
        ].includes(key)
    ),
  dialect: WORKBUDDY_ACP_DIALECT,
  loginCommand: [],
  account: {
    ...account,
    environment: (home, env) => {
      const pinned = account.environment(home, env)
      return { ...pinned, CODEBUDDY_CONFIG_DIR: pinned.WORKBUDDY_CONFIG_DIR }
    }
  },
  installDirectories: () => [],
  minimumVersions: ['2.156.0'],
  permissionModeConfig: {
    values: {
      ask: 'default',
      'accept-edits': 'acceptEdits',
      auto: 'auto',
      'full-access': 'fullAccess'
    }
  },
  modelDiscovery: {
    kind: 'session',
    listingNamesConfiguredModel: false,
    inPrivateFolder: true,
    listsOnDemand: true,
    sessionFolderArgs: () => [
      '--no-session-persistence',
      '--tools',
      '',
      '--strict-mcp-config',
      '--mcp-config',
      '{"mcpServers":{}}',
      '--setting-sources',
      '',
      '--settings',
      '{"disableAllHooks":true}'
    ]
  },
  instructions: deliverCodeBuddyInstructions,
  instructionsInWorkspace: true,
  compaction: true,
  compactionInstructions: true,
  transcriptImport: null,
  sessionHistory: {
    rowAgents: [],
    rowSessionId: (link) => link.handle.nativeId,
    parseResumeArgs: parseClaudeResumeArgs
  },
  keepsEverySession: true
}
