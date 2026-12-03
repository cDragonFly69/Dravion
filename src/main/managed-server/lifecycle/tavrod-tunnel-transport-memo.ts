export type TavrodTunnelTransport = 'tcp_forward' | 'stdio_bridge'

const transports = new Map<string, TavrodTunnelTransport>()

export function rememberTavrodTunnelTransport(
  targetId: string,
  transport: TavrodTunnelTransport
): void {
  transports.set(targetId, transport)
}

export function knownTavrodTunnelTransport(targetId: string): TavrodTunnelTransport | null {
  return transports.get(targetId) ?? null
}
