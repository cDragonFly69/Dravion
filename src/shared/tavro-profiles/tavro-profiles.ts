import './constants'
import { TAVRO_BROWSER_PARTITION } from '../browser/browser-session-partition'
import type { ExecutionHostId } from '../execution-host/execution-host'
import type { TavroCloudCapabilities } from './tavro-cloud-capabilities'

export const TAVRO_PROFILE_INDEX_SCHEMA_VERSION = 1
export const DEFAULT_LOCAL_TAVRO_PROFILE_ID = 'local-default'
export const DEFAULT_LOCAL_TAVRO_PROFILE_NAME = 'Personal'
/** Main -> renderer push when the stored auth status changed without the renderer asking. */
export const TAVRO_PROFILE_AUTH_STATUS_CHANGED_CHANNEL = 'tavroProfiles:authStatusChanged'
export const TAVRO_PROFILE_SIGN_IN_PROGRESS_CHANGED_CHANNEL = 'tavroProfiles:signInProgressChanged'
const LEGACY_TAVRO_BROWSER_SESSION_PARTITION_PREFIX = 'persist:tavro-browser-session-'

export type TavroProfileAvatar = {
  kind: 'initials'
  initials: string
  color: 'neutral'
}

export type TavroProfileKind = 'local' | 'cloud-linked'

export type TavroProfileCloudSummary = {
  /** Set by the local client from the configured issuer. Older profiles have no trusted origin. */
  authOrigin?: string
  cloudProfileId: string
  userId: string
  email: string
  displayName?: string
  avatarUrl?: string
  activeOrgId?: string
  activeOrgName?: string
  linkedAt: number
}

export type TavroCloudOrgSummary = {
  orgId: string
  name: string
  role?: string
}

export type { TavroCloudCapabilities, TavroCloudCapabilityFlags } from './tavro-cloud-capabilities'

export type TavroCloudSessionPersistence = 'none' | 'encrypted' | 'memory-only' | 'dev-plaintext'

export type TavroProfileAuthState = 'local' | 'unconfigured' | 'connected' | 'reconnect-required'

export type TavroProfileAuthStatus = {
  activeProfileId: string
  configured: boolean
  state: TavroProfileAuthState
  persistence: TavroCloudSessionPersistence
  cloud?: TavroProfileCloudSummary
  organizations?: TavroCloudOrgSummary[]
  capabilities?: TavroCloudCapabilities
  credentialError?: string
  setupMessage?: string
}

export type TavroProfileSummary = {
  id: string
  name: string
  avatar: TavroProfileAvatar
  kind: TavroProfileKind
  createdAt: number
  updatedAt: number
  lastOpenedAt: number
  cloud?: TavroProfileCloudSummary
}

export type TavroProfileIndex = {
  schemaVersion: number
  activeProfileId: string
  profiles: TavroProfileSummary[]
}

export type TavroProfileListState = {
  activeProfileId: string
  profiles: TavroProfileSummary[]
}

export type TavroProfileListResult = TavroProfileListState & {
  // Gate the multi-profile switcher; default builds use one-profile account menus.
  multiProfileUi: boolean
}

export type CreateLocalTavroProfileArgs = {
  name?: string
}

export type CreateLocalTavroProfileResult = TavroProfileListState & {
  profile: TavroProfileSummary
}

export type CreateCloudLinkedTavroProfileArgs = {
  orgId?: string
  name?: string
}

export type SwitchTavroProfileArgs = {
  profileId: string
}

export type SwitchTavroProfileResult = {
  status: 'already-active' | 'relaunching'
}

export type TransferTavroProfileProjectMode = 'move' | 'copy'

export type TransferTavroProfileProjectArgs = {
  sourceProfileId: string
  targetProfileId: string
  repoId: string
  mode: TransferTavroProfileProjectMode
}

export type FindTavroProfileProjectsByPathArgs = {
  path: string
  connectionId?: string | null
  executionHostId?: ExecutionHostId | null
  excludeProfileId?: string | null
}

export type TavroProfileProjectPresence = {
  profileId: string
  profileName: string
  profileKind: TavroProfileKind
  repoId: string
  repoName: string
}

export type FindTavroProfileProjectsByPathResult = {
  projects: TavroProfileProjectPresence[]
}

export type TransferTavroProfileProjectResult =
  | {
      status: 'transferred'
      mode: TransferTavroProfileProjectMode
      sourceProfileId: string
      targetProfileId: string
      sourceRepoId: string
      targetRepoId: string
      targetProjectId: string | null
      willRelaunch?: boolean
    }
  | {
      status: 'duplicate-target'
      sourceProfileId: string
      targetProfileId: string
      sourceRepoId: string
      duplicateRepoId: string
    }

/** A sign-in in flight; `link` is set only while the browser has not answered yet. */
export type TavroCloudSignInProgress = { link: string | null }

export type ConnectCurrentTavroProfileResult =
  | {
      status: 'connected'
      auth: TavroProfileAuthStatus
      activeProfileId: string
      profiles: TavroProfileSummary[]
    }
  | {
      status: 'unconfigured'
      auth: TavroProfileAuthStatus
    }
  | {
      status: 'cancelled'
      auth: TavroProfileAuthStatus
    }
  | {
      status: 'timed-out'
      auth: TavroProfileAuthStatus
    }
  | {
      status: 'failed'
      auth: TavroProfileAuthStatus
      error: string
    }

export type CreateCloudLinkedTavroProfileResult =
  | {
      status: 'created'
      auth: TavroProfileAuthStatus
      activeProfileId: string
      profiles: TavroProfileSummary[]
      profile: TavroProfileSummary
    }
  | {
      status: 'unconfigured' | 'reconnect-required'
      auth: TavroProfileAuthStatus
    }
  | {
      status: 'failed'
      auth: TavroProfileAuthStatus
      error: string
    }

export type SignOutCurrentTavroProfileResult = {
  status: 'signed-out'
  auth: TavroProfileAuthStatus
  activeProfileId: string
  profiles: TavroProfileSummary[]
}

export type SelectTavroProfileOrgArgs = {
  orgId: string
}

export type SelectTavroProfileOrgResult =
  | {
      status: 'selected'
      auth: TavroProfileAuthStatus
      activeProfileId: string
      profiles: TavroProfileSummary[]
    }
  | {
      status: 'unconfigured' | 'reconnect-required'
      auth: TavroProfileAuthStatus
    }
  | {
      status: 'failed'
      auth: TavroProfileAuthStatus
      error: string
    }

export type RefreshCurrentTavroProfileAuthResult =
  | {
      status: 'refreshed'
      auth: TavroProfileAuthStatus
      activeProfileId: string
      profiles: TavroProfileSummary[]
    }
  | {
      status: 'local' | 'unconfigured' | 'reconnect-required'
      auth: TavroProfileAuthStatus
    }
  | {
      status: 'failed'
      auth: TavroProfileAuthStatus
      error: string
    }

// Mirror the server’s fixed role enum so UI options cannot drift from accepted API values.
export type TavroOrgRole = 'owner' | 'admin' | 'member'

export type TavroOrgMember = {
  // Provisioned teammates without sign-in have no userId; disable mutations requiring that key.
  userId: string | null
  email: string
  displayName?: string
  role: TavroOrgRole
}

export type TavroOrgPendingInvite = {
  email: string
  role: TavroOrgRole
  createdAt: number
}

export type TavroOrgMembersRoster = {
  members: TavroOrgMember[]
  pendingInvites: TavroOrgPendingInvite[]
  viewerRole: TavroOrgRole
  canManageMembers: boolean
}

export type TavroProfileOrgMembersListArgs = {
  orgId: string
}

export type TavroProfileOrgMemberInviteArgs = {
  orgId: string
  email: string
  role: TavroOrgRole
}

export type TavroProfileOrgInviteRevokeArgs = {
  orgId: string
  email: string
}

export type TavroProfileOrgMemberChangeRoleArgs = {
  orgId: string
  userId: string
  role: TavroOrgRole
}

export type TavroProfileOrgMemberRemoveArgs = {
  orgId: string
  userId: string
}

export type TavroProfileOrgMembersListResult =
  | { status: 'ok'; roster: TavroOrgMembersRoster }
  | { status: 'unconfigured' | 'reconnect-required' }
  | { status: 'failed'; error: string }

export type TavroOrgInviteConflictReason = 'already_member' | 'already_invited'
export type TavroOrgMutationInvalidReason = 'cannot_change_own_role' | 'cannot_remove_self'

export type TavroProfileOrgMemberMutationResult =
  | { status: 'ok' }
  | { status: 'unconfigured' | 'reconnect-required' | 'forbidden' | 'not-found' }
  | { status: 'conflict'; reason: TavroOrgInviteConflictReason }
  | { status: 'invalid'; reason: TavroOrgMutationInvalidReason }
  | { status: 'failed'; error: string }

export function createDefaultLocalTavroProfile(now: number): TavroProfileSummary {
  return {
    id: DEFAULT_LOCAL_TAVRO_PROFILE_ID,
    name: DEFAULT_LOCAL_TAVRO_PROFILE_NAME,
    avatar: { kind: 'initials', initials: 'P', color: 'neutral' },
    kind: 'local',
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now
  }
}

function profilePartitionHash(value: string): string {
  let hash = 2166136261
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

export function getTavroProfileBrowserPartitionSegment(profileId: string): string {
  const safe = profileId.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 48) || 'profile'
  return `${safe}-${profilePartitionHash(profileId)}`
}

export function getTavroProfileBrowserDefaultPartition(profileId: string): string {
  if (profileId === DEFAULT_LOCAL_TAVRO_PROFILE_ID) {
    return TAVRO_BROWSER_PARTITION
  }
  return `persist:tavro-profile-${getTavroProfileBrowserPartitionSegment(profileId)}-browser-default`
}

export function getTavroProfileBrowserSessionPartition(
  profileId: string,
  browserSessionProfileId: string
): string {
  if (profileId === DEFAULT_LOCAL_TAVRO_PROFILE_ID) {
    return `${LEGACY_TAVRO_BROWSER_SESSION_PARTITION_PREFIX}${browserSessionProfileId}`
  }
  return `persist:tavro-profile-${getTavroProfileBrowserPartitionSegment(
    profileId
  )}-browser-session-${browserSessionProfileId}`
}
