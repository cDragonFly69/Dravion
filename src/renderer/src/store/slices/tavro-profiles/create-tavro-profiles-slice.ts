import type { StateCreator } from 'zustand'
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import type {
  TavroCloudSignInProgress,
  TavroProfileAuthStatus,
  TavroProfileSummary,
  SwitchTavroProfileResult,
  TransferTavroProfileProjectArgs,
  TransferTavroProfileProjectResult
} from '../../../../../shared/tavro-profiles/tavro-profiles'
import type { AppState } from '../../types'
import {
  createTavroProfilesAuthActions,
  type TavroProfilesAuthActions
} from './tavro-profiles-auth-actions'

export type TavroProfilesSlice = TavroProfilesAuthActions & {
  tavroProfiles: TavroProfileSummary[]
  activeTavroProfileId: string | null
  tavroProfileAuthStatus: TavroProfileAuthStatus | null
  tavroProfileSignInProgress: TavroCloudSignInProgress | null
  tavroProfilesMultiProfileUi: boolean
  tavroProfilesLoading: boolean
  tavroProfileSwitching: boolean
  fetchTavroProfiles: () => Promise<void>
  fetchTavroProfileAuthStatus: () => Promise<TavroProfileAuthStatus | null>
  createLocalTavroProfile: (name?: string) => Promise<TavroProfileSummary | null>
  switchTavroProfile: (profileId: string) => Promise<SwitchTavroProfileResult | null>
  transferTavroProfileProject: (
    args: TransferTavroProfileProjectArgs
  ) => Promise<TransferTavroProfileProjectResult | null>
}

export const createTavroProfilesSlice: StateCreator<AppState, [], [], TavroProfilesSlice> = (
  set,
  get,
  api
) => ({
  tavroProfiles: [],
  activeTavroProfileId: null,
  tavroProfileAuthStatus: null,
  tavroProfileSignInProgress: null,
  tavroProfilesMultiProfileUi: false,
  tavroProfilesLoading: false,
  tavroProfileSwitching: false,

  fetchTavroProfiles: async () => {
    set({ tavroProfilesLoading: true })
    try {
      const [state, authStatus] = await Promise.all([
        window.api.tavroProfiles.list(),
        window.api.tavroProfiles.authStatus()
      ])
      set({
        activeTavroProfileId: state.activeProfileId,
        tavroProfiles: state.profiles,
        tavroProfilesMultiProfileUi: state.multiProfileUi,
        tavroProfileAuthStatus: authStatus,
        tavroProfilesLoading: false
      })
    } catch (err) {
      console.error('Failed to fetch Tavro profiles:', err)
      set({ tavroProfilesLoading: false })
    }
  },

  fetchTavroProfileAuthStatus: async () => {
    try {
      const authStatus = await window.api.tavroProfiles.authStatus()
      set({ tavroProfileAuthStatus: authStatus })
      return authStatus
    } catch (err) {
      console.error('Failed to fetch Tavro profile auth status:', err)
      return null
    }
  },

  createLocalTavroProfile: async (name) => {
    try {
      const state = await window.api.tavroProfiles.createLocal({ name })
      set({
        activeTavroProfileId: state.activeProfileId,
        tavroProfiles: state.profiles
      })
      void get().fetchTavroProfileAuthStatus()
      return state.profile
    } catch (err) {
      console.error('Failed to create Tavro profile:', err)
      toast.error(
        translate('auto.store.slices.tavro.profiles.612f7f6861', 'Failed to create profile'),
        {
          description: err instanceof Error ? err.message : String(err)
        }
      )
      return null
    }
  },

  ...createTavroProfilesAuthActions(set, get, api),

  switchTavroProfile: async (profileId) => {
    if (!profileId || profileId === get().activeTavroProfileId) {
      return { status: 'already-active' }
    }
    set({ tavroProfileSwitching: true })
    try {
      const result = await window.api.tavroProfiles.switchProfile({ profileId })
      if (result?.status !== 'relaunching') {
        // Only actual relaunch locks switcher; stale already-active answers must unlock it.
        set({ tavroProfileSwitching: false })
      }
      return result
    } catch (err) {
      console.error('Failed to switch Tavro profile:', err)
      set({ tavroProfileSwitching: false })
      toast.error(
        translate('auto.store.slices.tavro.profiles.7d4bc516ee', 'Failed to switch profile'),
        {
          description: err instanceof Error ? err.message : String(err)
        }
      )
      return null
    }
  },

  transferTavroProfileProject: async (args) => {
    try {
      const result = await window.api.tavroProfiles.transferProject(args)
      if (result.status === 'duplicate-target') {
        toast.error(
          translate(
            'auto.store.slices.tavro.profiles.f518e89aa5',
            'Project already exists in that profile'
          )
        )
      }
      if (result.status === 'transferred' && result.willRelaunch) {
        set({ tavroProfileSwitching: true })
      }
      return result
    } catch (err) {
      console.error('Failed to transfer Tavro profile project:', err)
      toast.error(
        translate('auto.store.slices.tavro.profiles.f03ae7f27b', 'Failed to transfer project'),
        {
          description: err instanceof Error ? err.message : String(err)
        }
      )
      return null
    }
  }
})
