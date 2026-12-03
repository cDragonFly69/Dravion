import type { TavroCloudAuthConfig } from '../cloud-auth/profile-cloud-auth-config'
import { TavroCloudRequestError, selectTavroCloudOrg } from '../cloud-auth/profile-cloud-client'
import { forceRefreshTavroCloudSession } from '../cloud-session/profile-cloud-session-refresh'
import type { ActiveTavroProfileState } from '../profile-index-store'
import type { TavroProfileListState } from '../../../shared/tavro-profiles/tavro-profiles'
import {
  beginCloudSessionRelink,
  commitCloudSessionRelink,
  readLinkedCloudSession
} from '../cloud-session/profile-cloud-session-owner'

export async function selectCloudOrg(input: {
  config: TavroCloudAuthConfig
  active: ActiveTavroProfileState
  userDataPath: string
  orgId: string
}): Promise<TavroProfileListState | null> {
  const profileId = input.active.profile.id
  const cloud = input.active.profile.cloud
  const session = readLinkedCloudSession(
    profileId,
    input.userDataPath,
    cloud,
    input.config.apiBaseUrl
  )
  if (!cloud || !session) {
    return null
  }
  const ticket = beginCloudSessionRelink(profileId, input.userDataPath)
  let selected
  try {
    selected = await selectTavroCloudOrg(input.config, session, input.orgId)
  } catch (error) {
    if (!(error instanceof TavroCloudRequestError) || error.statusCode !== 401) {
      throw error
    }
    const refreshed = await forceRefreshTavroCloudSession(
      input.config,
      input.active,
      input.userDataPath,
      session
    )
    if (refreshed.status !== 'found') {
      throw error
    }
    selected = await selectTavroCloudOrg(input.config, refreshed.session, input.orgId)
  }
  if (
    selected.cloud.userId !== cloud.userId ||
    selected.cloud.cloudProfileId !== cloud.cloudProfileId ||
    selected.cloud.activeOrgId !== input.orgId
  ) {
    throw new Error('tavro_cloud_org_selection_identity_mismatch')
  }
  const list = commitCloudSessionRelink(profileId, input.userDataPath, ticket, selected)
  if (!list) {
    throw new Error('stale_cloud_session_mutation')
  }
  return list
}
