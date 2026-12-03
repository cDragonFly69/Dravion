import type { Implementation } from '../generated/acp-protocol.generated'
import type { AcpLaunchSpec } from './acp-launch-contract'

export const TAVRO_ACP_CLIENT_INFO: Implementation = { name: 'tavro', version: '1' }

/** The identity initialize sends to a spec's agent. */
export function acpClientInfo(
  spec: Pick<AcpLaunchSpec, 'clientInfo'>,
  fallback: Implementation = TAVRO_ACP_CLIENT_INFO
): Implementation {
  return spec.clientInfo ?? fallback
}
