import { TavroRuntimeRpcServer } from '../../runtime/rpc/server/runtime-rpc'
import type { TavroRuntimeService } from '../../runtime/tavro-runtime'
import type { TavrodOptions } from '../serve-startup/tavrod-start-contract'
import { resolveTavrodWebClientRoot } from '../serve-startup/tavrod-command-arguments'
import {
  clearDesktopRuntimeFallbackPort,
  tavrodWsPortOptions
} from '../serve-startup/tavrod-ws-port-policy'

export function createTavrodRuntimeRpcServer(
  runtime: TavroRuntimeService,
  userDataPath: string,
  options: TavrodOptions,
  bindHost: string
): TavroRuntimeRpcServer {
  clearDesktopRuntimeFallbackPort(userDataPath)
  return new TavroRuntimeRpcServer({
    runtime,
    userDataPath,
    enableWebSocket: true,
    // Pin operator exposure across restarts; pairing must not silently widen a loopback bind.
    pinnedBindHost: bindHost,
    serveNetworkSources: {
      allowPublic: options.allowPublic === true,
      refusePublic: options.refusePublic === true,
      pairingAddress: options.pairingAddress ?? null
    },
    webClientRoot: resolveTavrodWebClientRoot(options.webClientRoot),
    ...tavrodWsPortOptions(options.port)
  })
}
