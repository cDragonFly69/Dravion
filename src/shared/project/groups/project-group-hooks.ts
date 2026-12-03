import type {
  TavroHooks,
  RepoHookSettings,
  SetupRunPolicy
} from '../../workspace-setup/tavro-yaml-hook-types'
import type { SetupConfig } from '../../workspace-setup/hooks/tavro-hook-setup-config'
export type GroupHookCheckResult = {
  status?: 'ok' | 'error'
  hasHooks: boolean
  hooks: TavroHooks | null
  mayNeedUpdate: boolean
  unavailable?: 'wsl-distro-stopped' | 'wsl-distro-unverifiable'
  hookSettings?: RepoHookSettings
  setupRunPolicy: SetupRunPolicy
  setupConfig: SetupConfig | null
}
