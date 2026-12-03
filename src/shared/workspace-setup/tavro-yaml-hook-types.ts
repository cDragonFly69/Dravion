export type SetupRunPolicy = 'ask' | 'run-by-default' | 'skip-by-default'
export type SetupAgentStartupPolicy = 'start-immediately' | 'wait-for-setup'
export type HookCommandSourcePolicy = 'shared-only' | 'local-only' | 'run-both'

export type TavroHooks = {
  scripts: {
    setup?: string // Runs after worktree is created
    archive?: string // Runs before worktree is archived
  }
  setupAgentStartupPolicy?: SetupAgentStartupPolicy
  issueCommand?: string // Shared default command for linked GitHub issues
  defaultTabs?: TavroDefaultTabTemplate[] // Terminal tabs to create once for a new worktree
  environmentRecipes?: TavroVmRecipe[] // Project-scoped per-workspace environment recipes
  environmentRecipeDiagnostics?: TavroVmRecipeDiagnostic[] // Non-fatal validation issues from environmentRecipes
  worktree?: TavroWorktreeDefaults // Project-scoped defaults applied when a worktree is created
}

export type TavroWorktreeDefaults = {
  // Share large rebuildable directories such as node_modules across worktrees instead of copying installs.
  sharedDirectories?: string[]
}

export type TavroDefaultTabTemplate = {
  title?: string
  color?: string
  command?: string
}

export type EphemeralVmCheckoutMode = 'tavro-worktree' | 'provisioned-root'

export type TavroVmRecipe = {
  id: string
  name: string
  create: string
  checkoutMode?: EphemeralVmCheckoutMode
  description?: string
  suspend?: string
  resume?: string
  destroy?: string
  destroyDisabled?: boolean
  // Per-mode wall-clock limits; tavro.yaml accepts one number for every mode or a per-mode map.
  timeoutSeconds?: TavroVmRecipeTimeoutSeconds
  // Opt-in allowlist of Tavro's environment variables the scripts receive (plus a safe base set).
  // Omitted means scripts inherit the full environment.
  passEnv?: string[]
}

export type TavroVmRecipeLifecycleMode = 'create' | 'suspend' | 'resume' | 'destroy'

export type TavroVmRecipeTimeoutSeconds = Partial<Record<TavroVmRecipeLifecycleMode, number>>

export type TavroVmRecipeDiagnostic = {
  index: number
  field?: string
  message: string
}

export type RepoHookSettings = {
  // Retain the old hook-UI mode so persisted state reads without migration.
  mode: 'auto' | 'override'
  setupRunPolicy?: SetupRunPolicy
  setupAgentStartupPolicy?: SetupAgentStartupPolicy
  commandSourcePolicy?: HookCommandSourcePolicy
  scripts: {
    setup: string
    archive: string
  }
}

export type PersistedTrustedTavroHookEntry = {
  contentHash: string
  approvedAt: number
  /** Earlier approvals, newest first, so switching between branches' scripts doesn't re-prompt. */
  previousContentHashes?: string[]
}

export type PersistedTrustedTavroHookRepo = {
  all?: {
    approvedAt: number
  }
  setup?: PersistedTrustedTavroHookEntry
  archive?: PersistedTrustedTavroHookEntry
  issueCommand?: PersistedTrustedTavroHookEntry
  vmRecipe?: PersistedTrustedTavroHookEntry
}

export type PersistedTrustedTavroHooks = Record<string, PersistedTrustedTavroHookRepo>
