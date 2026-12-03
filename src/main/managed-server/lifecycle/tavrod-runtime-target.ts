import type { NodeRuntimeTarget } from '../../../shared/node-runtime/node-runtime-pin'
import { resolveTavrodDeploymentTargetFacts } from '../install/tavrod-deployment-target'
import { TavrodHostUnsupportedError } from '../../tavrod/diagnostics/tavrod-host-unavailable'
import type { TavrodHostTransport } from '../install/tavrod-host-transport'
import { pinnedRuntimeTargetForHost } from '../install/pinned-runtime-host-target'
import type { RemoteHostPlatform } from '../../ssh/remote-host/ssh-remote-platform'

/** Lets a caller that knows the host kind add its own fix; the message is the one SSH shows. */
export class TavrodHostGlibcUnsupportedError extends TavrodHostUnsupportedError {
  constructor(target: string, glibc: string) {
    super(`No Tavro runtime supports ${target} with glibc ${glibc}.`)
  }
}

export async function resolveTavrodRuntimeTarget(options: {
  conn: TavrodHostTransport
  host: RemoteHostPlatform
  signal?: AbortSignal
  exec?: (command: string) => Promise<string>
}): Promise<NodeRuntimeTarget> {
  const facts = await resolveTavrodDeploymentTargetFacts(options)
  const target = pinnedRuntimeTargetForHost(facts)
  if (!target) {
    const glibc = facts.glibc ? `${facts.glibc.major}.${facts.glibc.minor}` : 'unknown'
    throw new TavrodHostGlibcUnsupportedError(facts.target, glibc)
  }
  return target
}
