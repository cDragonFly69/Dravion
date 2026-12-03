import { useAppStore } from '@/store'
import {
  isTavroCloudTeamFeatureBlocked,
  type TavroCloudTeamFeatureFlag
} from '../../../shared/tavro-profiles/tavro-cloud-team-policy'

export function useTavroTeamFeatureBlocked(flag: TavroCloudTeamFeatureFlag): boolean {
  return useAppStore((state) => isTavroCloudTeamFeatureBlocked(state.tavroProfileAuthStatus, flag))
}
