import { resolveEnvironment } from '../../../shared/remote-runtime/host-store/runtime-environment-store'
import type { TavrodManagedServing } from './tavrod-managed-serving'
import { verifyManagedTunnelServing } from './tavrod-managed-tunnel'

/** Return unverifiable on failures rather than throwing. */
export function verifyTavrodManagedServing(
  userDataPath: string,
  selector: string
): Promise<TavrodManagedServing> {
  return Promise.resolve()
    .then(async () => verifyManagedTunnelServing(await resolveEnvironment(userDataPath, selector)))
    .catch((error: unknown) => ({ state: 'unverifiable', detail: String(error) }))
}
