// Lost channels drop their sockets but keep the listener; tunnel reconnect logic owns recovery.
import { TavrodStdioBridgeUnavailableError } from '../../tavrod/diagnostics/tavrod-host-unavailable'
import type { TavrodHostTransport } from '../install/tavrod-host-transport'
import {
  checkTavrodStdioBridge,
  openTavrodStdioBridgeChannel,
  resolveTavrodStdioBridge,
  type TavrodStdioBridge
} from './tavrod-stdio-bridge'
import { listenTavrodStdioBridge } from './tavrod-stdio-bridge-listener'

import type { RemoteCommandChannel } from '../install/remote-install-transport'
import type { SshConnection } from '../../ssh/connection/ssh-connection'
import type {
  PortForwardStartOptions,
  SshPortForwardProvider,
  StartedPortForward
} from '../../ssh/port-forwarding/ssh-port-forward-provider'

export type TavrodStdioBridgeDependencies = {
  resolveBridge: (conn: TavrodHostTransport, port: number) => Promise<TavrodStdioBridge>
  checkBridge: (conn: TavrodHostTransport, bridge: TavrodStdioBridge) => Promise<unknown>
  openChannel: (conn: TavrodHostTransport, bridge: TavrodStdioBridge) => Promise<RemoteCommandChannel>
}

export const TAVROD_STDIO_BRIDGE_DEPENDENCIES: TavrodStdioBridgeDependencies = {
  resolveBridge: resolveTavrodStdioBridge,
  checkBridge: checkTavrodStdioBridge,
  openChannel: openTavrodStdioBridgeChannel
}

export class TavrodStdioBridgePortForwardProvider implements SshPortForwardProvider {
  constructor(
    private readonly dependencies: TavrodStdioBridgeDependencies = TAVROD_STDIO_BRIDGE_DEPENDENCIES
  ) {}

  canHandle(conn: SshConnection): boolean {
    return conn.getClient() !== null || conn.usesSystemSshTransport()
  }

  start(conn: SshConnection, options: PortForwardStartOptions): Promise<StartedPortForward> {
    return startTavrodStdioBridge(conn, options, this.dependencies)
  }
}

export async function startTavrodStdioBridge(
  host: TavrodHostTransport,
  options: PortForwardStartOptions,
  deps: TavrodStdioBridgeDependencies,
  maxChannels?: number
): Promise<StartedPortForward> {
  let bridge: Promise<TavrodStdioBridge> | null = null
  // Retry failed bridge resolution on the next socket.
  const resolveBridge = (): Promise<TavrodStdioBridge> => {
    bridge ??= deps.resolveBridge(host, options.remotePort).catch((error: unknown) => {
      bridge = null
      throw error
    })
    return bridge
  }
  try {
    await deps.checkBridge(host, await resolveBridge())
  } catch (error) {
    if (error instanceof TavrodStdioBridgeUnavailableError) {
      throw error
    }
    // Lost contact does not prove bridge absence; let new sockets resolve it again.
    console.warn('[ssh] Tavro stdio bridge check was unverifiable:', error)
  }
  return listenTavrodStdioBridge(
    options,
    async () => {
      const resolved = await resolveBridge()
      return { channel: await deps.openChannel(host, resolved), mode: resolved.mode }
    },
    maxChannels
  )
}
