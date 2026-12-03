import { processEnvWithoutAgentSession } from '../../../shared/agent-launch/startup/parent-agent-session-env'
import {
  resolveProviderChildEnv,
  type ProviderProcessLaunch
} from '../../provider-process/provider-process-launch'
import { protectedProxyEndpoint } from './network-desktop'
import { isNetworkProxyEnvKey, managedProxyEnvironment } from './proxy-environment'

export function managedExecutorEnvironment<T extends NodeJS.ProcessEnv>(parent: T): T {
  const endpoint = protectedProxyEndpoint('executor')
  return endpoint ? managedProxyEnvironment(parent, endpoint) : parent
}

export function managedExecutorLaunch<T extends ProviderProcessLaunch>(
  launch: T,
  endpoint = protectedProxyEndpoint('executor')
): T {
  if (!endpoint) {
    return launch
  }
  const inherited = processEnvWithoutAgentSession()
  const env = managedProxyEnvironment(resolveProviderChildEnv(launch, inherited), endpoint)
  return {
    ...launch,
    env: Object.fromEntries(
      Object.entries(env).filter((entry): entry is [string, string] => entry[1] !== undefined)
    ),
    envToDelete: [
      ...(launch.envToDelete ?? []).filter((key) => !isNetworkProxyEnvKey(key)),
      ...Object.keys(inherited).filter(
        (key) => isNetworkProxyEnvKey(key) && !Object.hasOwn(env, key)
      )
    ]
  }
}
