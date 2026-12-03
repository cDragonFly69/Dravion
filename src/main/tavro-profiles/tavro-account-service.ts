import type {
  ConnectCurrentTavroProfileResult,
  CreateCloudLinkedTavroProfileArgs,
  CreateCloudLinkedTavroProfileResult,
  TavroProfileAuthStatus,
  RefreshCurrentTavroProfileAuthResult,
  SelectTavroProfileOrgResult,
  SignOutCurrentTavroProfileResult
} from '../../shared/tavro-profiles/tavro-profiles'
import { getProfileUserDataPath } from './profile-storage-paths'
import {
  connectCurrentTavroProfile,
  createCloudLinkedTavroProfile,
  getCurrentTavroProfileAuthStatus,
  selectCurrentTavroProfileOrg,
  signOutCurrentTavroProfile
} from './cloud-auth/profile-cloud-service'
import { refreshCurrentTavroProfileAuth } from './cloud-auth/profile-cloud-capability-refresh'
import { openTavroCloudConsole } from './cloud-console/cloud-console-link'
import type {
  TavroCloudConsoleOpenResult,
  TavroCloudConsoleSection
} from '../../shared/tavro-cloud-console'
import type { TavroCloudAuthConfig } from './cloud-auth/profile-cloud-auth-config'
import { signInCurrentTavroProfileWithCode } from './cloud-auth/profile-cloud-code-sign-in'
import type { TavroCloudAuthorizationCode } from './cloud-auth/profile-cloud-pkce'
import type {
  CloudAccountTransition,
  CloudSessionCommitGuards
} from './cloud-session/profile-cloud-session-commit'

/** Side effects every account change must run, whichever caller (window or runtime RPC) made it. */
export type TavroAccountLifecycleHooks = {
  /** After a sign-in, org change or capability refresh succeeds. */
  onAuthMutation?: () => void
  /** After `onAuthMutation`, for a completed sign-in only (never a refresh), even as the same account. */
  onSignedIn?: () => void
  /** Before sign-out touches the network, so nothing keeps running as the old account. */
  onBeforeSignOut?: () => void
  onAfterSignOut?: () => void
}

export type TavroAccountServicePorts = {
  /** Hosts without a browser (tavrod) never start the loopback flow, so they pass a refusing opener. */
  openBrowser: (url: string) => Promise<void>
  userDataPath?: () => string
  hooks?: TavroAccountLifecycleHooks
  /** Links other features made under an account; while they exist, only that account may be
   * signed in (D5). */
  accountBoundLinks?: AccountBoundLinks
}

export type AccountBoundLinks = {
  /** The profile whose links these are; an account change for any other profile is refused. */
  profileId: () => string | null
  /** Why `nextUserId` may not become the account, or null. A link with no recorded owner belongs
   * to `profileUserId`, the profile's current account. */
  refusal: (nextUserId: string, profileUserId: string | null) => string | null
  /** The accounts the links belong to and the bots that hold them, for a page that warns before a move. */
  holders?: (profileUserId: string | null) => { ownerUserIds: string[]; botNames: string[] }
}

/** One Tavro account per host; Electron-free so desktop and tavrod share it. */
export class TavroAccountService {
  private readonly openBrowser: (url: string) => Promise<void>
  private readonly userDataPath: () => string
  private readonly hooks: TavroAccountLifecycleHooks
  private readonly accountBoundLinks: AccountBoundLinks | undefined
  private readonly signOutListeners = new Set<() => void>()

  constructor(ports: TavroAccountServicePorts) {
    this.openBrowser = ports.openBrowser
    this.userDataPath = ports.userDataPath ?? getProfileUserDataPath
    this.hooks = ports.hooks ?? {}
    this.accountBoundLinks = ports.accountBoundLinks
  }

  /** Checked against the exchanged identity right before an account is committed. */
  private readonly mayCommit = (transition: CloudAccountTransition): string | null => {
    const links = this.accountBoundLinks
    if (!links) {
      return null
    }
    if (links.profileId() !== transition.profileId) {
      return 'The Tavro profile changed during sign-in. Try again.'
    }
    return links.refusal(transition.nextUserId, transition.currentUserId)
  }

  getAuthStatus(): TavroProfileAuthStatus {
    return getCurrentTavroProfileAuthStatus(this.userDataPath())
  }

  /** What a sign-in's approval page shows before it moves this host to another account: the
   *  account it was on, and who its bots' links belong to. */
  signInContext(): {
    previous: { userId: string; email: string } | null
    links: { ownerUserIds: string[]; botNames: string[] } | null
  } {
    const cloud = this.getAuthStatus().cloud
    const previous = cloud ? { userId: cloud.userId, email: cloud.email } : null
    const links = this.accountBoundLinks?.holders?.(previous?.userId ?? null) ?? null
    return { previous, links: links && links.ownerUserIds.length > 0 ? links : null }
  }

  async connect(): Promise<ConnectCurrentTavroProfileResult> {
    const result = await connectCurrentTavroProfile(
      this.userDataPath(),
      this.openBrowser,
      this.mayCommit
    )
    if (result.status === 'connected') {
      this.hooks.onAuthMutation?.()
      this.hooks.onSignedIn?.()
    }
    return result
  }

  /** Finishes a sign-in whose browser leg ran on another device. */
  async signInWithCode(
    config: TavroCloudAuthConfig,
    code: TavroCloudAuthorizationCode,
    guards: Pick<
      CloudSessionCommitGuards,
      'signal' | 'requireSealedStorage' | 'expectedLinkEpoch'
    > = {}
  ): Promise<ConnectCurrentTavroProfileResult> {
    const result = await signInCurrentTavroProfileWithCode(this.userDataPath(), config, code, {
      ...guards,
      mayCommit: this.mayCommit
    })
    if (result.status === 'connected') {
      this.hooks.onAuthMutation?.()
      this.hooks.onSignedIn?.()
    }
    return result
  }

  /** `onCreated` runs before the account hooks, for per-profile setup the caller owns. */
  async createCloudLinked(
    args: CreateCloudLinkedTavroProfileArgs,
    onCreated?: (profileId: string) => void
  ): Promise<CreateCloudLinkedTavroProfileResult> {
    const result = await createCloudLinkedTavroProfile(this.userDataPath(), args)
    if (result.status === 'created') {
      onCreated?.(result.profile.id)
      this.hooks.onAuthMutation?.()
    }
    return result
  }

  openConsole(section: TavroCloudConsoleSection): Promise<TavroCloudConsoleOpenResult> {
    return openTavroCloudConsole(this.userDataPath(), section, this.openBrowser)
  }

  async refreshAuth(options?: {
    notifyUnchanged?: boolean
  }): Promise<RefreshCurrentTavroProfileAuthResult> {
    const previous = options?.notifyUnchanged === false ? this.getAuthStatus() : undefined
    const result = await refreshCurrentTavroProfileAuth(this.userDataPath())
    if (result.status === 'refreshed' && (!previous || authPolicyChanged(previous, result.auth))) {
      this.hooks.onAuthMutation?.()
    }
    return result
  }

  async selectOrg(orgId: string): Promise<SelectTavroProfileOrgResult> {
    const result = await selectCurrentTavroProfileOrg(this.userDataPath(), orgId)
    if (result.status === 'selected') {
      this.hooks.onAuthMutation?.()
    }
    return result
  }

  /** Every sign-out, whichever caller (window or runtime RPC) made it. */
  onSignOutStarted(listener: () => void): () => void {
    this.signOutListeners.add(listener)
    return () => {
      this.signOutListeners.delete(listener)
    }
  }

  async signOut(): Promise<SignOutCurrentTavroProfileResult> {
    for (const listener of this.signOutListeners) {
      listener()
    }
    this.hooks.onBeforeSignOut?.()
    return signOutCurrentTavroProfile(this.userDataPath()).finally(this.hooks.onAfterSignOut)
  }
}

function authPolicyChanged(previous: TavroProfileAuthStatus, next: TavroProfileAuthStatus): boolean {
  return (
    previous.cloud?.activeOrgId !== next.cloud?.activeOrgId ||
    previous.cloud?.activeOrgName !== next.cloud?.activeOrgName ||
    previous.cloud?.displayName !== next.cloud?.displayName ||
    previous.cloud?.email !== next.cloud?.email ||
    previous.cloud?.avatarUrl !== next.cloud?.avatarUrl ||
    previous.state !== next.state ||
    JSON.stringify(previous.capabilities?.flags) !== JSON.stringify(next.capabilities?.flags) ||
    JSON.stringify(previous.capabilities?.teamPolicy) !==
      JSON.stringify(next.capabilities?.teamPolicy)
  )
}
