import { hostMallocTunablesLaunchEnv } from '../../memory/host-malloc-tunables'
import type { TavrodHostTransport } from '../../managed-server/install/tavrod-host-transport'

/** An older slot would leak GLIBC_TUNABLES to user shells, so only this build's own slot gets it. */
export function withOwnBuildLaunchEnv<T extends TavrodHostTransport>(
  conn: T,
  ownBuildVersion: () => string | null
): T {
  const tavrodLaunchEnv: TavrodHostTransport['tavrodLaunchEnv'] = async (launch) => [
    ...((await conn.tavrodLaunchEnv?.(launch)) ?? []),
    ...(launch.fullVersion === ownBuildVersion() ? hostMallocTunablesLaunchEnv() : [])
  ]
  // Delegate rather than spread so prototype methods survive; #private fields would still need explicit forwarding.
  return Object.create(conn, { tavrodLaunchEnv: { value: tavrodLaunchEnv } })
}
