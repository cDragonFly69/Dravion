import type { ServeReadiness } from '../../server/serve-readiness'
import type { TavroRuntimeRpcServer } from '../../runtime/rpc/server/runtime-rpc'
import { buildServePairingReadiness } from '../../server/serve-pairing-readiness'
import type { TavrodHealth } from '../diagnostics/tavrod-health'
import type { TavrodOptions } from './tavrod-start-contract'

export async function buildTavrodServeReadiness(input: {
  options: TavrodOptions
  runtimeId: string
  rpc: Pick<TavroRuntimeRpcServer, 'getWebSocketEndpoint' | 'createPairingOffer'>
  collectHealth: () => Promise<TavrodHealth>
}): Promise<ServeReadiness> {
  return {
    runtimeId: input.runtimeId,
    ...(await buildServePairingReadiness(input.options, input.rpc)),
    // WSL CLI reconciliation runs only in desktop launch, so no repair is pending here.
    managedWslCliReconciliation: 'settled',
    // Deployers inspect readiness health to reject hosts whose terminal daemon is unavailable.
    health: await input.collectHealth()
  }
}
