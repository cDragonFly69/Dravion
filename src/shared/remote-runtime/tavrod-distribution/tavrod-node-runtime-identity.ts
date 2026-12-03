import { NODE_RUNTIME_PIN } from '../../node-runtime/node-runtime-pin'
import type { TavrodPreflightRuntimeIdentity } from './tavrod-profile-preflight'

/** What a Node slot's candidate must report: the pinned runtime, never a host Node. */
export const TAVROD_NODE_RUNTIME_IDENTITY: TavrodPreflightRuntimeIdentity = {
  runtime: 'node',
  runtimeVersion: NODE_RUNTIME_PIN.version
}
