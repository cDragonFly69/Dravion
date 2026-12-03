import { PROXY_ENV_KEYS } from '../../shared/network/network-proxy'
import { recognizeAgentProcessFromCommandLine } from '../../shared/agent-status/process/agent-process-recognition'
import {
  readMacosSystemProxyEnvironment,
  type MacosSystemProxyEnvironment
} from './macos-system-proxy-environment'

const PROXY_KEYS = new Set(PROXY_ENV_KEYS.map((key) => key.toUpperCase()))
const SYSTEM_PROXY_NOT_APPLIED = {
  pac: 'PAC and automatic proxy discovery cannot be represented by CLI proxy variables.',
  scoped: 'Scoped system proxy rules cannot be represented by CLI proxy variables.',
  socks: 'The system SOCKS policy has no equivalent HTTP and HTTPS proxy configuration.',
  invalid: 'The system proxy configuration could not be validated.',
  'read-failed': 'The execution host system proxy configuration could not be read.'
} as const

/** Apply only after user and account overlays, including intentional empty proxy values. */
export async function withAgentSystemProxyEnvironment(
  agent: string | undefined,
  env: Readonly<Record<string, string>>,
  options: {
    inheritedEnv?: NodeJS.ProcessEnv
    command?: string
    platform?: NodeJS.Platform
    read?: () => Promise<MacosSystemProxyEnvironment>
    warn?: (message: string) => void
  } = {}
): Promise<Record<string, string>> {
  if (
    (options.platform ?? process.platform) !== 'darwin' ||
    (agent ?? recognizeAgentProcessFromCommandLine(options.command)?.agent) !== 'antigravity'
  ) {
    return { ...env }
  }
  const inherited = options.inheritedEnv ?? process.env
  if (
    [env, inherited].some((values) =>
      Object.entries(values).some(
        ([key, value]) => value !== undefined && PROXY_KEYS.has(key.toUpperCase())
      )
    )
  ) {
    return { ...env }
  }
  const system = await (options.read ?? readMacosSystemProxyEnvironment)()
  const warn = options.warn ?? console.warn
  if (system.kind === 'environment') {
    const bypass = env.NO_PROXY ?? env.no_proxy ?? inherited.NO_PROXY ?? inherited.no_proxy
    if (bypass !== undefined) {
      // Child launchers merge ambient variables again; both spellings must carry the override.
      return { ...env, ...system.env, NO_PROXY: bypass, no_proxy: bypass }
    }
    if (system.omittedBypassRules > 0) {
      warn(
        `[antigravity] System fixed proxy applied; ${system.omittedBypassRules} bypass rules cannot be represented exactly by CLI NO_PROXY and were omitted. Those targets use the proxy.`
      )
    }
    return { ...env, ...system.env }
  }
  if (system.kind !== 'none') {
    warn(`[antigravity] System proxy not applied: ${SYSTEM_PROXY_NOT_APPLIED[system.reason]}`)
  }
  return { ...env }
}
