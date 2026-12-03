import type {
  CreateCloudLinkedTavroProfileArgs,
  TavroProfileListState
} from '../../../shared/tavro-profiles/tavro-profiles'
import type { ActiveTavroProfileState } from '../profile-index-store'
import { createCloudLinkedTavroProfileRecord, linkTavroProfileToCloud } from './profile-cloud-index'
import { readCloudSession, signInCloudSession } from '../cloud-session/profile-cloud-session-owner'
import { createDevTavroCloudSession } from './profile-cloud-dev-auth'
import { DEV_TAVRO_SESSION_ORIGIN } from './profile-cloud-auth-config'
import { sessionBelongsToProfile } from '../cloud-session/profile-cloud-session-identity'

type DevCreateProfileResult =
  | {
      status: 'created'
      list: ReturnType<typeof createCloudLinkedTavroProfileRecord>
    }
  | { status: 'reconnect-required' }

type DevMutationResult =
  | {
      status: 'updated'
      list: TavroProfileListState
    }
  | { status: 'reconnect-required' }

function hasDevSession(active: ActiveTavroProfileState, userDataPath: string): boolean {
  const saved = readCloudSession(active.profile.id, userDataPath)
  return (
    saved.status === 'found' &&
    sessionBelongsToProfile(saved.session, active.profile.cloud, DEV_TAVRO_SESSION_ORIGIN)
  )
}

export function connectDevTavroCloudProfile(
  active: ActiveTavroProfileState,
  userDataPath: string
): TavroProfileListState {
  const session = createDevTavroCloudSession({ localProfileId: active.profile.id })
  signInCloudSession(active.profile.id, userDataPath, session)
  return linkTavroProfileToCloud(active.profile.id, session.cloud, userDataPath)
}

export function createDevCloudLinkedTavroProfile(
  active: ActiveTavroProfileState,
  userDataPath: string,
  args: CreateCloudLinkedTavroProfileArgs
): DevCreateProfileResult {
  if (!hasDevSession(active, userDataPath)) {
    return { status: 'reconnect-required' }
  }
  const session = createDevTavroCloudSession({ orgId: args.orgId })
  const list = createCloudLinkedTavroProfileRecord(session.cloud, { name: args.name }, userDataPath)
  signInCloudSession(list.profile.id, userDataPath, session)
  return { status: 'created', list }
}

export function refreshDevTavroCloudProfile(
  active: ActiveTavroProfileState,
  userDataPath: string
): DevMutationResult {
  if (!active.profile.cloud || !hasDevSession(active, userDataPath)) {
    return { status: 'reconnect-required' }
  }
  const session = createDevTavroCloudSession({
    localProfileId: active.profile.id,
    cloudProfileId: active.profile.cloud.cloudProfileId,
    orgId: active.profile.cloud.activeOrgId
  })
  signInCloudSession(active.profile.id, userDataPath, session)
  return {
    status: 'updated',
    list: linkTavroProfileToCloud(active.profile.id, session.cloud, userDataPath)
  }
}

export function selectDevTavroCloudOrg(
  active: ActiveTavroProfileState,
  userDataPath: string,
  orgId: string
): DevMutationResult {
  if (!active.profile.cloud || !hasDevSession(active, userDataPath)) {
    return { status: 'reconnect-required' }
  }
  const session = createDevTavroCloudSession({
    localProfileId: active.profile.id,
    cloudProfileId: active.profile.cloud.cloudProfileId,
    orgId
  })
  signInCloudSession(active.profile.id, userDataPath, session)
  return {
    status: 'updated',
    list: linkTavroProfileToCloud(active.profile.id, session.cloud, userDataPath)
  }
}
