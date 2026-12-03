import type {
  TavroCloudSignInProgress,
  ConnectCurrentTavroProfileResult,
  CreateCloudLinkedTavroProfileArgs,
  CreateCloudLinkedTavroProfileResult,
  CreateLocalTavroProfileArgs,
  CreateLocalTavroProfileResult,
  FindTavroProfileProjectsByPathArgs,
  FindTavroProfileProjectsByPathResult,
  TavroProfileAuthStatus,
  TavroProfileListResult,
  TavroProfileOrgInviteRevokeArgs,
  TavroProfileOrgMemberChangeRoleArgs,
  TavroProfileOrgMemberInviteArgs,
  TavroProfileOrgMemberMutationResult,
  TavroProfileOrgMemberRemoveArgs,
  TavroProfileOrgMembersListArgs,
  TavroProfileOrgMembersListResult,
  RefreshCurrentTavroProfileAuthResult,
  SelectTavroProfileOrgArgs,
  SelectTavroProfileOrgResult,
  SignOutCurrentTavroProfileResult,
  SwitchTavroProfileArgs,
  SwitchTavroProfileResult,
  TransferTavroProfileProjectArgs,
  TransferTavroProfileProjectResult
} from '../../../shared/tavro-profiles/tavro-profiles'
import type {
  TavroCloudConsoleOpenArgs,
  TavroCloudConsoleOpenResult
} from '../../../shared/tavro-cloud-console'

export type TavroProfileApi = {
  list: () => Promise<TavroProfileListResult>
  authStatus: () => Promise<TavroProfileAuthStatus>
  /** Fires when main changed the stored auth status on its own (e.g. a revoked session). */
  onAuthStatusChanged: (callback: () => void) => () => void
  createLocal: (args?: CreateLocalTavroProfileArgs) => Promise<CreateLocalTavroProfileResult>
  createCloudLinked: (
    args?: CreateCloudLinkedTavroProfileArgs
  ) => Promise<CreateCloudLinkedTavroProfileResult>
  switchProfile: (args: SwitchTavroProfileArgs) => Promise<SwitchTavroProfileResult>
  transferProject: (
    args: TransferTavroProfileProjectArgs
  ) => Promise<TransferTavroProfileProjectResult>
  findProjectProfiles: (
    args: FindTavroProfileProjectsByPathArgs
  ) => Promise<FindTavroProfileProjectsByPathResult>
  connectCurrent: () => Promise<ConnectCurrentTavroProfileResult>
  signInProgress: () => Promise<TavroCloudSignInProgress | null>
  onSignInProgressChanged: (
    callback: (progress: TavroCloudSignInProgress | null) => void
  ) => () => void
  cancelSignIn: () => Promise<void>
  refreshAuth: () => Promise<RefreshCurrentTavroProfileAuthResult>
  signOutCurrent: () => Promise<SignOutCurrentTavroProfileResult>
  selectOrg: (args: SelectTavroProfileOrgArgs) => Promise<SelectTavroProfileOrgResult>
  orgMembersList: (args: TavroProfileOrgMembersListArgs) => Promise<TavroProfileOrgMembersListResult>
  orgMemberInvite: (
    args: TavroProfileOrgMemberInviteArgs
  ) => Promise<TavroProfileOrgMemberMutationResult>
  orgInviteRevoke: (
    args: TavroProfileOrgInviteRevokeArgs
  ) => Promise<TavroProfileOrgMemberMutationResult>
  orgMemberChangeRole: (
    args: TavroProfileOrgMemberChangeRoleArgs
  ) => Promise<TavroProfileOrgMemberMutationResult>
  orgMemberRemove: (
    args: TavroProfileOrgMemberRemoveArgs
  ) => Promise<TavroProfileOrgMemberMutationResult>
  /** Opens a web console page in the system browser, signed in when auth issues a ticket. */
  openCloudConsole: (args: TavroCloudConsoleOpenArgs) => Promise<TavroCloudConsoleOpenResult>
}
