import type {
  TavroProfileOrgInviteRevokeArgs,
  TavroProfileOrgMemberChangeRoleArgs,
  TavroProfileOrgMemberInviteArgs,
  TavroProfileOrgMemberMutationResult,
  TavroProfileOrgMemberRemoveArgs,
  TavroProfileOrgMembersListResult
} from '../../../shared/tavro-profiles/tavro-profiles'
import type { ActiveTavroProfileState } from '../profile-index-store'
import { ensureActiveTavroProfile } from '../profile-index-store'
import type { TavroCloudAuthConfig } from '../cloud-auth/profile-cloud-auth-config'
import {
  getTavroCloudAuthConfig,
  isTavroCloudDevAuthEnabled
} from '../cloud-auth/profile-cloud-auth-config'
import type { TavroCloudSession } from '../cloud-session/profile-cloud-session-store'
import { TavroCloudRequestError } from '../cloud-auth/profile-cloud-client'
import { runWithFreshTavroCloudSession } from '../cloud-session/profile-cloud-session-refresh'
import {
  changeTavroCloudOrgMemberRole,
  inviteTavroCloudOrgMember,
  listTavroCloudOrgMembers,
  removeTavroCloudOrgMember,
  revokeTavroCloudOrgInvite
} from './profile-cloud-org-members-client'
import {
  changeDevTavroCloudOrgMemberRole,
  inviteDevTavroCloudOrgMember,
  listDevTavroCloudOrgMembers,
  removeDevTavroCloudOrgMember,
  revokeDevTavroCloudOrgInvite
} from './profile-cloud-dev-org-members'

type OrgCallResult<T> =
  | { status: 'ok'; value: T }
  | { status: 'reconnect-required' }
  | { status: 'request-error'; error: TavroCloudRequestError }
  | { status: 'failed'; error: string }

// Only 401 should trigger session refresh; return business/permission failures as values.
async function runOrgMemberCall<T>(
  config: TavroCloudAuthConfig,
  active: ActiveTavroProfileState,
  userDataPath: string,
  call: (session: TavroCloudSession) => Promise<T>
): Promise<OrgCallResult<T>> {
  try {
    const operation = await runWithFreshTavroCloudSession(
      config,
      active,
      userDataPath,
      async (session) => {
        try {
          return { ok: true as const, value: await call(session) }
        } catch (error) {
          if (error instanceof TavroCloudRequestError && error.statusCode !== 401) {
            return { ok: false as const, error }
          }
          throw error
        }
      }
    )
    if (operation.status !== 'ok') {
      return { status: 'reconnect-required' }
    }
    const outcome = operation.value
    return outcome.ok
      ? { status: 'ok', value: outcome.value }
      : { status: 'request-error', error: outcome.error }
  } catch (error) {
    return { status: 'failed', error: error instanceof Error ? error.message : String(error) }
  }
}

function mapMutationRequestError(error: TavroCloudRequestError): TavroProfileOrgMemberMutationResult {
  switch (error.statusCode) {
    case 403:
      return { status: 'forbidden' }
    case 404:
      return { status: 'not-found' }
    case 409:
      return {
        status: 'conflict',
        reason: error.errorCode === 'already_member' ? 'already_member' : 'already_invited'
      }
    case 400:
      return {
        status: 'invalid',
        reason:
          error.errorCode === 'cannot_remove_self' ? 'cannot_remove_self' : 'cannot_change_own_role'
      }
    default:
      return { status: 'failed', error: error.message }
  }
}

function mapMutationResult(result: OrgCallResult<void>): TavroProfileOrgMemberMutationResult {
  switch (result.status) {
    case 'ok':
      return { status: 'ok' }
    case 'reconnect-required':
      return { status: 'reconnect-required' }
    case 'request-error':
      return mapMutationRequestError(result.error)
    case 'failed':
      return { status: 'failed', error: result.error }
  }
}

export async function listTavroProfileOrgMembers(
  userDataPath: string,
  orgId: string
): Promise<TavroProfileOrgMembersListResult> {
  const active = ensureActiveTavroProfile(userDataPath)
  if (isTavroCloudDevAuthEnabled()) {
    return { status: 'ok', roster: listDevTavroCloudOrgMembers(orgId) }
  }
  const configState = getTavroCloudAuthConfig()
  if (!configState.configured) {
    return { status: 'unconfigured' }
  }
  const result = await runOrgMemberCall(configState.config, active, userDataPath, (session) =>
    listTavroCloudOrgMembers(configState.config, session, orgId)
  )
  switch (result.status) {
    case 'ok':
      return { status: 'ok', roster: result.value }
    case 'reconnect-required':
      return { status: 'reconnect-required' }
    case 'request-error':
      return { status: 'failed', error: result.error.message }
    case 'failed':
      return { status: 'failed', error: result.error }
  }
}

export async function inviteTavroProfileOrgMember(
  userDataPath: string,
  args: TavroProfileOrgMemberInviteArgs
): Promise<TavroProfileOrgMemberMutationResult> {
  const active = ensureActiveTavroProfile(userDataPath)
  if (isTavroCloudDevAuthEnabled()) {
    return inviteDevTavroCloudOrgMember(args)
  }
  const configState = getTavroCloudAuthConfig()
  if (!configState.configured) {
    return { status: 'unconfigured' }
  }
  return mapMutationResult(
    await runOrgMemberCall(configState.config, active, userDataPath, (session) =>
      inviteTavroCloudOrgMember(configState.config, session, args)
    )
  )
}

export async function revokeTavroProfileOrgInvite(
  userDataPath: string,
  args: TavroProfileOrgInviteRevokeArgs
): Promise<TavroProfileOrgMemberMutationResult> {
  const active = ensureActiveTavroProfile(userDataPath)
  if (isTavroCloudDevAuthEnabled()) {
    return revokeDevTavroCloudOrgInvite(args)
  }
  const configState = getTavroCloudAuthConfig()
  if (!configState.configured) {
    return { status: 'unconfigured' }
  }
  return mapMutationResult(
    await runOrgMemberCall(configState.config, active, userDataPath, (session) =>
      revokeTavroCloudOrgInvite(configState.config, session, args)
    )
  )
}

export async function changeTavroProfileOrgMemberRole(
  userDataPath: string,
  args: TavroProfileOrgMemberChangeRoleArgs
): Promise<TavroProfileOrgMemberMutationResult> {
  const active = ensureActiveTavroProfile(userDataPath)
  if (isTavroCloudDevAuthEnabled()) {
    return changeDevTavroCloudOrgMemberRole(args)
  }
  const configState = getTavroCloudAuthConfig()
  if (!configState.configured) {
    return { status: 'unconfigured' }
  }
  return mapMutationResult(
    await runOrgMemberCall(configState.config, active, userDataPath, (session) =>
      changeTavroCloudOrgMemberRole(configState.config, session, args)
    )
  )
}

export async function removeTavroProfileOrgMember(
  userDataPath: string,
  args: TavroProfileOrgMemberRemoveArgs
): Promise<TavroProfileOrgMemberMutationResult> {
  const active = ensureActiveTavroProfile(userDataPath)
  if (isTavroCloudDevAuthEnabled()) {
    return removeDevTavroCloudOrgMember(args)
  }
  const configState = getTavroCloudAuthConfig()
  if (!configState.configured) {
    return { status: 'unconfigured' }
  }
  return mapMutationResult(
    await runOrgMemberCall(configState.config, active, userDataPath, (session) =>
      removeTavroCloudOrgMember(configState.config, session, args)
    )
  )
}
