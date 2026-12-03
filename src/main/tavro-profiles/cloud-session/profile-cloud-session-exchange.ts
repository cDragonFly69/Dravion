import type {
  TavroCloudCapabilities,
  TavroCloudOrgSummary,
  TavroProfileCloudSummary
} from '../../../shared/tavro-profiles/tavro-profiles'

export type TavroCloudSessionExchangeResponse = {
  accessToken: string
  refreshToken: string
  expiresAt: number
  cloud: TavroProfileCloudSummary
  organizations?: TavroCloudOrgSummary[]
  capabilities: TavroCloudCapabilities
}
