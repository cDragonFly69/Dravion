import { ipcMain } from 'electron'
import type {
  TavroOrgRole,
  TavroProfileOrgInviteRevokeArgs,
  TavroProfileOrgMemberChangeRoleArgs,
  TavroProfileOrgMemberInviteArgs,
  TavroProfileOrgMemberMutationResult,
  TavroProfileOrgMemberRemoveArgs,
  TavroProfileOrgMembersListArgs,
  TavroProfileOrgMembersListResult
} from '../../../shared/tavro-profiles/tavro-profiles'
import { getProfileUserDataPath } from '../../tavro-profiles/profile-storage-paths'
import {
  changeTavroProfileOrgMemberRole,
  inviteTavroProfileOrgMember,
  listTavroProfileOrgMembers,
  removeTavroProfileOrgMember,
  revokeTavroProfileOrgInvite
} from '../../tavro-profiles/cloud-org/profile-cloud-org-members-service'

function orgMembersScopedArgs(args: unknown): { orgId: string; record: Record<string, unknown> } {
  if (!args || typeof args !== 'object') {
    throw new Error('invalid_tavro_profile_org_selection')
  }
  const record = args as Record<string, unknown>
  const orgId = typeof record.orgId === 'string' ? record.orgId.trim() : ''
  if (!orgId) {
    throw new Error('invalid_tavro_profile_org_selection')
  }
  return { orgId, record }
}

function orgRoleFromUnknown(value: unknown): TavroOrgRole {
  if (value === 'owner' || value === 'admin' || value === 'member') {
    return value
  }
  throw new Error('invalid_tavro_org_role')
}

function orgEmailFromUnknown(value: unknown): string {
  const email = typeof value === 'string' ? value.trim() : ''
  if (!email) {
    throw new Error('invalid_tavro_org_member_email')
  }
  return email
}

function orgUserIdFromUnknown(value: unknown): string {
  const userId = typeof value === 'string' ? value.trim() : ''
  if (!userId) {
    throw new Error('invalid_tavro_org_member_user')
  }
  return userId
}

function orgMemberInviteArgsFromUnknown(args: unknown): TavroProfileOrgMemberInviteArgs {
  const { orgId, record } = orgMembersScopedArgs(args)
  return { orgId, email: orgEmailFromUnknown(record.email), role: orgRoleFromUnknown(record.role) }
}

function orgInviteRevokeArgsFromUnknown(args: unknown): TavroProfileOrgInviteRevokeArgs {
  const { orgId, record } = orgMembersScopedArgs(args)
  return { orgId, email: orgEmailFromUnknown(record.email) }
}

function orgMemberChangeRoleArgsFromUnknown(args: unknown): TavroProfileOrgMemberChangeRoleArgs {
  const { orgId, record } = orgMembersScopedArgs(args)
  return {
    orgId,
    userId: orgUserIdFromUnknown(record.userId),
    role: orgRoleFromUnknown(record.role)
  }
}

function orgMemberRemoveArgsFromUnknown(args: unknown): TavroProfileOrgMemberRemoveArgs {
  const { orgId, record } = orgMembersScopedArgs(args)
  return { orgId, userId: orgUserIdFromUnknown(record.userId) }
}

export function registerTavroProfileOrgMemberHandlers(): void {
  ipcMain.handle(
    'tavroProfiles:orgMembersList',
    async (
      _event,
      rawArgs: TavroProfileOrgMembersListArgs
    ): Promise<TavroProfileOrgMembersListResult> =>
      listTavroProfileOrgMembers(getProfileUserDataPath(), orgMembersScopedArgs(rawArgs).orgId)
  )

  ipcMain.handle(
    'tavroProfiles:orgMemberInvite',
    async (
      _event,
      rawArgs: TavroProfileOrgMemberInviteArgs
    ): Promise<TavroProfileOrgMemberMutationResult> =>
      inviteTavroProfileOrgMember(getProfileUserDataPath(), orgMemberInviteArgsFromUnknown(rawArgs))
  )

  ipcMain.handle(
    'tavroProfiles:orgInviteRevoke',
    async (
      _event,
      rawArgs: TavroProfileOrgInviteRevokeArgs
    ): Promise<TavroProfileOrgMemberMutationResult> =>
      revokeTavroProfileOrgInvite(getProfileUserDataPath(), orgInviteRevokeArgsFromUnknown(rawArgs))
  )

  ipcMain.handle(
    'tavroProfiles:orgMemberChangeRole',
    async (
      _event,
      rawArgs: TavroProfileOrgMemberChangeRoleArgs
    ): Promise<TavroProfileOrgMemberMutationResult> =>
      changeTavroProfileOrgMemberRole(
        getProfileUserDataPath(),
        orgMemberChangeRoleArgsFromUnknown(rawArgs)
      )
  )

  ipcMain.handle(
    'tavroProfiles:orgMemberRemove',
    async (
      _event,
      rawArgs: TavroProfileOrgMemberRemoveArgs
    ): Promise<TavroProfileOrgMemberMutationResult> =>
      removeTavroProfileOrgMember(getProfileUserDataPath(), orgMemberRemoveArgsFromUnknown(rawArgs))
  )
}
