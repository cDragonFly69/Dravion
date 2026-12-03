import { closeSync, constants, fstatSync, openSync, readSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { errnoCodeOrUnknown } from '../../../shared/errors/errno-code'
import {
  tokenizeStartupCommand,
  type AgentStartupShell
} from '../../../shared/agent-launch/startup/tui-agent-startup-shell'
import { managedClaudeProxy } from './network-desktop'
import { isNetworkProxyEnvKey, managedProxyEnvironment } from './proxy-environment'

const MAX_SETTINGS_BYTES = 1024 * 1024
const MAX_MANAGED_SETTINGS_FILES = 100
type ClaudeNetworkLaunch = {
  cwd?: string
  remote?: boolean
  args?: readonly string[]
  terminalCommand?: string
  terminalShell?: AgentStartupShell
  settings?: unknown
}

type ClaudeSettingsAudit = (settings: Record<string, unknown>, env: Record<string, unknown>) => void

/** Auth/account routing runs first, so network policy checks the configuration Claude will actually use. */
export function managedClaudeEnvironment<T extends NodeJS.ProcessEnv>(
  parent: T,
  launch: ClaudeNetworkLaunch = {}
): T {
  const proxy = managedClaudeProxy()
  if (!proxy) {
    return parent
  }
  if (launch.remote) {
    throw new Error(
      'This Claude launch runs on a different host. The desktop Claude proxy cannot be applied there.'
    )
  }
  if (proxy.strict) {
    assertClaudeSettingsUseProtectedProxy(parent, launch)
  }
  return managedProxyEnvironment(parent, proxy.endpoint)
}

export function assertClaudeSettingsUseProtectedProxy(
  env: NodeJS.ProcessEnv,
  launch: ClaudeNetworkLaunch
): void {
  auditClaudeLaunchSettings(
    env,
    launch,
    (_settings, configuredEnv) => {
      if (Object.keys(configuredEnv).some(isNetworkProxyEnvKey)) {
        throw settingsOverrideError()
      }
    },
    isNetworkProxyEnvKey
  )
}

export function auditClaudeLaunchSettings(
  env: NodeJS.ProcessEnv,
  launch: ClaudeNetworkLaunch,
  audit: ClaudeSettingsAudit,
  isOverrideKey?: (key: string) => boolean
): void {
  const cwd = launch.cwd ?? process.cwd()
  const home = env.HOME || env.USERPROFILE || homedir()
  const configDir = resolve(cwd, env.CLAUDE_CONFIG_DIR || join(home, '.claude'))
  const paths = new Set([join(configDir, 'settings.json'), join(configDir, 'settings.local.json')])
  for (let folder = resolve(cwd); folder !== resolve(home); folder = dirname(folder)) {
    paths.add(join(folder, '.claude', 'settings.json'))
    paths.add(join(folder, '.claude', 'settings.local.json'))
    if (folder === dirname(folder)) {
      break
    }
  }
  paths.add(join(home, '.claude', 'managed-settings.json'))
  const systemDir =
    process.platform === 'darwin'
      ? '/Library/Application Support/ClaudeCode'
      : process.platform === 'linux'
        ? '/etc/claude-code'
        : join(process.env.ProgramFiles || 'C:\\Program Files', 'ClaudeCode')
  paths.add(join(systemDir, 'managed-settings.json'))
  for (const path of managedSettingsFiles(join(systemDir, 'managed-settings.d'))) {
    paths.add(path)
  }
  for (const path of paths) {
    checkSettings(readSettingsFile(path, true), audit)
  }
  if (typeof launch.settings === 'string') {
    checkSettingsArgument(launch.settings, cwd, audit)
  } else {
    checkSettings(launch.settings, audit)
  }
  const command =
    launch.terminalCommand &&
    tokenizeStartupCommand(launch.terminalCommand, launch.terminalShell ?? 'posix')
  if (command && !command.ok) {
    throw new Error('Claude terminal arguments could not be checked for proxy overrides.')
  }
  const args = launch.args ?? (command ? command.tokens : [])
  if (command) {
    for (const argument of command.tokens) {
      const assignment = /^([a-z_][a-z0-9_]*)=/i.exec(argument)
      if (!assignment?.[1]) {
        break
      }
      if (isOverrideKey?.(assignment[1])) {
        throw settingsOverrideError()
      }
    }
  }
  for (const [index, argument] of args.entries()) {
    if (argument === '--') {
      break
    }
    if (argument === '--settings' && args[index + 1]) {
      checkSettingsArgument(args[index + 1]!, cwd, audit)
    }
    if (argument.startsWith('--settings=')) {
      checkSettingsArgument(argument.slice('--settings='.length), cwd, audit)
    }
  }
}

function managedSettingsFiles(directory: string): string[] {
  let names: string[]
  try {
    names = readdirSync(directory).filter((name) => name.endsWith('.json'))
  } catch (error) {
    if (errnoCodeOrUnknown(error) === 'ENOENT') {
      return []
    }
    throw settingsError()
  }
  if (names.length > MAX_MANAGED_SETTINGS_FILES) {
    throw settingsError()
  }
  return names.map((name) => join(directory, name))
}

function checkSettingsArgument(raw: string, cwd: string, audit: ClaudeSettingsAudit): void {
  checkSettings(
    raw.trimStart().startsWith('{')
      ? parseSettings(raw)
      : readSettingsFile(resolve(cwd, raw), false),
    audit
  )
}

function readSettingsFile(path: string, optional: boolean): unknown {
  let descriptor: number
  try {
    descriptor = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK)
  } catch (error) {
    if (optional && errnoCodeOrUnknown(error) === 'ENOENT') {
      return undefined
    }
    throw settingsError()
  }
  try {
    const info = fstatSync(descriptor)
    if (!info.isFile() || info.size > MAX_SETTINGS_BYTES) {
      throw settingsError()
    }
    const buffer = Buffer.alloc(info.size + 1)
    const size = readSync(descriptor, buffer, 0, buffer.length, 0)
    if (size !== info.size) {
      throw settingsError()
    }
    return parseSettings(buffer.toString('utf8', 0, size))
  } finally {
    closeSync(descriptor)
  }
}

function parseSettings(raw: string): unknown {
  if (Buffer.byteLength(raw) > MAX_SETTINGS_BYTES) {
    throw settingsError()
  }
  try {
    return JSON.parse(raw.replace(/^\uFEFF/, ''))
  } catch {
    throw settingsError()
  }
}

function isSettingsObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function checkSettings(settings: unknown, audit: ClaudeSettingsAudit): void {
  if (settings === undefined) {
    return
  }
  if (!isSettingsObject(settings)) {
    throw settingsError()
  }
  const env = Object.hasOwn(settings, 'env') ? settings.env : {}
  if (!isSettingsObject(env)) {
    throw settingsError()
  }
  audit(settings, env)
}

function settingsError(): Error {
  return new Error('Claude launch settings could not be checked for overrides.')
}

function settingsOverrideError(): Error {
  return new Error(
    'Claude launch configuration contains a proxy override. Remove it to launch Claude with strict protection.'
  )
}
