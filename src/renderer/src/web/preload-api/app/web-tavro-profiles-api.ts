import type { PreloadApi } from '../../../../../preload/api-types'
import {
  DEFAULT_LOCAL_TAVRO_PROFILE_ID,
  createDefaultLocalTavroProfile
} from '../../../../../shared/tavro-profiles/tavro-profiles'
import { noopUnsubscribe } from '../web-storage'

export function createWebTavroProfilesApi(): Partial<PreloadApi> {
  const webTavroProfileAuthStatus = () =>
    Promise.resolve({
      activeProfileId: DEFAULT_LOCAL_TAVRO_PROFILE_ID,
      configured: false,
      state: 'unconfigured' as const,
      persistence: 'none' as const,
      setupMessage: 'Tavro Cloud sign-in is not available in the browser fallback.'
    })
  return {
    tavroProfiles: {
      list: () =>
        Promise.resolve({
          activeProfileId: DEFAULT_LOCAL_TAVRO_PROFILE_ID,
          profiles: [createDefaultLocalTavroProfile(0)],
          multiProfileUi: false
        }),
      authStatus: webTavroProfileAuthStatus,
      onAuthStatusChanged: () => noopUnsubscribe,
      onSignInProgressChanged: () => noopUnsubscribe,
      createLocal: () =>
        Promise.resolve({
          activeProfileId: DEFAULT_LOCAL_TAVRO_PROFILE_ID,
          profiles: [createDefaultLocalTavroProfile(0)],
          profile: createDefaultLocalTavroProfile(0)
        }),
      createCloudLinked: async () => ({
        status: 'unconfigured',
        auth: await webTavroProfileAuthStatus()
      }),
      switchProfile: () => Promise.resolve({ status: 'already-active' }),
      transferProject: (args) =>
        Promise.resolve({
          status: 'duplicate-target',
          sourceProfileId: args.sourceProfileId,
          targetProfileId: args.targetProfileId,
          sourceRepoId: args.repoId,
          duplicateRepoId: args.repoId
        }),
      findProjectProfiles: async () => ({ projects: [] }),
      connectCurrent: async () => ({
        status: 'unconfigured',
        auth: await webTavroProfileAuthStatus()
      }),
      signInProgress: async () => null,
      cancelSignIn: async () => {},
      refreshAuth: async () => ({
        status: 'unconfigured',
        auth: await webTavroProfileAuthStatus()
      }),
      signOutCurrent: async () => ({
        status: 'signed-out',
        auth: await webTavroProfileAuthStatus(),
        activeProfileId: DEFAULT_LOCAL_TAVRO_PROFILE_ID,
        profiles: [createDefaultLocalTavroProfile(0)]
      }),
      selectOrg: async () => ({
        status: 'unconfigured',
        auth: await webTavroProfileAuthStatus()
      }),
      orgMembersList: async () => ({ status: 'unconfigured' }),
      orgMemberInvite: async () => ({ status: 'unconfigured' }),
      orgInviteRevoke: async () => ({ status: 'unconfigured' }),
      orgMemberChangeRole: async () => ({ status: 'unconfigured' }),
      orgMemberRemove: async () => ({ status: 'unconfigured' }),
      openCloudConsole: async () => ({ status: 'unconfigured' })
    }
  }
}
