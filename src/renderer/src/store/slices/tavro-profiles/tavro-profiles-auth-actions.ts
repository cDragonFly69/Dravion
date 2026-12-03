import type { StateCreator } from 'zustand'
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import type {
  ConnectCurrentTavroProfileResult,
  CreateCloudLinkedTavroProfileResult,
  RefreshCurrentTavroProfileAuthResult,
  SelectTavroProfileOrgResult,
  SignOutCurrentTavroProfileResult
} from '../../../../../shared/tavro-profiles/tavro-profiles'
import type { AppState } from '../../types'

export type TavroProfilesAuthActions = {
  createCloudLinkedTavroProfile: (args: {
    orgId?: string
    name?: string
  }) => Promise<CreateCloudLinkedTavroProfileResult | null>
  connectCurrentTavroProfile: () => Promise<ConnectCurrentTavroProfileResult | null>
  refreshCurrentTavroProfileAuth: () => Promise<RefreshCurrentTavroProfileAuthResult | null>
  signOutCurrentTavroProfile: () => Promise<SignOutCurrentTavroProfileResult | null>
  selectTavroProfileOrg: (orgId: string) => Promise<SelectTavroProfileOrgResult | null>
}

export const createTavroProfilesAuthActions: StateCreator<
  AppState,
  [],
  [],
  TavroProfilesAuthActions
> = (set, get) => {
  let nextConnectAttempt = 0
  let appliedConnectAttempt = 0

  return {
    createCloudLinkedTavroProfile: async (args) => {
      try {
        const result = await window.api.tavroProfiles.createCloudLinked(args)
        set({
          tavroProfileAuthStatus: result.auth,
          ...(result.status === 'created'
            ? {
                activeTavroProfileId: result.activeProfileId,
                tavroProfiles: result.profiles
              }
            : {})
        })
        if (result.status === 'created') {
          toast.success(
            translate('auto.store.slices.tavro.profiles.319d7cf39b', 'Cloud profile created')
          )
        } else if (result.status === 'reconnect-required') {
          toast.error(
            translate('auto.store.slices.tavro.profiles.d6e764e7db', 'Reconnect this profile')
          )
        } else if (result.status === 'failed') {
          toast.error(
            translate(
              'auto.store.slices.tavro.profiles.f0c9e11a6d',
              'Failed to create cloud profile'
            ),
            { description: result.error }
          )
        }
        return result
      } catch (err) {
        console.error('Failed to create Tavro cloud profile:', err)
        toast.error(
          translate('auto.store.slices.tavro.profiles.f0c9e11a6d', 'Failed to create cloud profile'),
          {
            description: err instanceof Error ? err.message : String(err)
          }
        )
        return null
      }
    },

    connectCurrentTavroProfile: async () => {
      const attempt = ++nextConnectAttempt
      try {
        // Pending PKCE must not block retry; newer linked waits supersede older callbacks.
        const result = await window.api.tavroProfiles.connectCurrent()
        if (attempt < appliedConnectAttempt) {
          return result
        }
        const alreadyConnected = get().tavroProfileAuthStatus?.state === 'connected'
        set({
          tavroProfileAuthStatus: result.auth,
          ...(result.status === 'connected'
            ? {
                activeTavroProfileId: result.activeProfileId,
                tavroProfiles: result.profiles
              }
            : {})
        })
        if (result.status === 'connected') {
          appliedConnectAttempt = attempt
          if (!alreadyConnected) {
            toast.success(
              translate('auto.store.slices.tavro.profiles.9fcb07a796', 'Profile connected')
            )
          }
        } else if (result.status === 'unconfigured') {
          toast.error(
            translate(
              'auto.store.slices.tavro.profiles.8b8fa73174',
              'Tavro Cloud sign-in is not configured'
            ),
            {
              description: result.auth.setupMessage
            }
          )
        } else if (result.status === 'timed-out' && !alreadyConnected) {
          toast.error(
            translate('auto.store.slices.tavro.profiles.signInTimedOut', 'Sign-in timed out')
          )
        } else if (
          result.status === 'failed' &&
          !alreadyConnected &&
          result.auth.state !== 'connected'
        ) {
          toast.error(
            translate('auto.store.slices.tavro.profiles.33290e88ed', 'Failed to connect profile'),
            { description: result.error }
          )
        }
        return result
      } catch (err) {
        console.error('Failed to connect Tavro profile:', err)
        if (
          attempt >= appliedConnectAttempt &&
          get().tavroProfileAuthStatus?.state !== 'connected'
        ) {
          toast.error(
            translate('auto.store.slices.tavro.profiles.33290e88ed', 'Failed to connect profile'),
            {
              description: err instanceof Error ? err.message : String(err)
            }
          )
        }
        return null
      }
    },

    refreshCurrentTavroProfileAuth: async () => {
      try {
        const result = await window.api.tavroProfiles.refreshAuth()
        set({
          tavroProfileAuthStatus: result.auth,
          ...(result.status === 'refreshed'
            ? {
                activeTavroProfileId: result.activeProfileId,
                tavroProfiles: result.profiles
              }
            : {})
        })
        if (result.status === 'reconnect-required') {
          toast.error(
            translate('auto.store.slices.tavro.profiles.d6e764e7db', 'Reconnect this profile')
          )
        } else if (result.status === 'failed') {
          toast.error(
            translate(
              'auto.store.slices.tavro.profiles.2f6c78a039',
              'Failed to refresh profile auth'
            ),
            { description: result.error }
          )
        }
        return result
      } catch (err) {
        console.error('Failed to refresh Tavro profile auth:', err)
        toast.error(
          translate('auto.store.slices.tavro.profiles.2f6c78a039', 'Failed to refresh profile auth'),
          {
            description: err instanceof Error ? err.message : String(err)
          }
        )
        return null
      }
    },

    signOutCurrentTavroProfile: async () => {
      nextConnectAttempt += 1
      appliedConnectAttempt = nextConnectAttempt
      try {
        const result = await window.api.tavroProfiles.signOutCurrent()
        set({
          activeTavroProfileId: result.activeProfileId,
          tavroProfiles: result.profiles,
          tavroProfileAuthStatus: result.auth
        })
        if (result.auth.state !== 'connected') {
          toast.success(
            translate('auto.store.slices.tavro.profiles.a37b5e6d37', 'Signed out of Tavro')
          )
        }
        return result
      } catch (err) {
        console.error('Failed to sign out of Tavro profile:', err)
        toast.error(translate('auto.store.slices.tavro.profiles.83600521e7', 'Failed to sign out'), {
          description: err instanceof Error ? err.message : String(err)
        })
        return null
      }
    },

    selectTavroProfileOrg: async (orgId) => {
      try {
        const result = await window.api.tavroProfiles.selectOrg({ orgId })
        set({
          tavroProfileAuthStatus: result.auth,
          ...(result.status === 'selected'
            ? {
                activeTavroProfileId: result.activeProfileId,
                tavroProfiles: result.profiles
              }
            : {})
        })
        if (result.status === 'reconnect-required') {
          toast.error(
            translate('auto.store.slices.tavro.profiles.d6e764e7db', 'Reconnect this profile')
          )
        } else if (result.status === 'failed') {
          toast.error(
            translate(
              'auto.store.slices.tavro.profiles.76deec8f58',
              'Failed to switch organization'
            ),
            { description: result.error }
          )
        }
        return result
      } catch (err) {
        console.error('Failed to switch Tavro profile org:', err)
        toast.error(
          translate('auto.store.slices.tavro.profiles.76deec8f58', 'Failed to switch organization'),
          {
            description: err instanceof Error ? err.message : String(err)
          }
        )
        return null
      }
    }
  }
}
