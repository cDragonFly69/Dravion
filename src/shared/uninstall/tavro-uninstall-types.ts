/** How this copy of Tavro was installed; decides the last step the user takes to delete the app. */
export type TavroUninstallInstallKind =
  | 'mac-app'
  | 'mac-homebrew'
  | 'windows-installer'
  | 'linux-appimage'
  | 'linux-package'
  | 'unknown'

/** One part of the cleanup, run in this order. */
export type TavroUninstallStep =
  | 'agent-hooks'
  | 'cli-command'
  | 'background-service'
  | 'hook-scripts'
  | 'ssh-hosts'
  | 'terminal-daemon'

export const TAVRO_UNINSTALL_STEPS: readonly TavroUninstallStep[] = [
  'agent-hooks',
  'cli-command',
  'background-service',
  'hook-scripts',
  'ssh-hosts',
  // Last, so no other step depends on it; it ends the user's open terminals.
  'terminal-daemon'
]

/**
 * `kept-shared`: another Tavro build still uses it, so it stays.
 * `needs-user`: Tavro can't do it from here (an offline SSH host); the entry names what to run.
 */
export type TavroUninstallEntryState = 'present' | 'removed' | 'kept-shared' | 'needs-user' | 'error'

/** A file Tavro changes; `tavroData` is set when it sits in Tavro's own data folder. */
export type TavroUninstallPath = {
  /** The full path, with the home folder shown as `~`. */
  path: string
  /** `relative` is the part after the account home or the data folder. */
  tavroData: { kind: 'codex-account' | 'app-data'; relative: string } | null
}

export type TavroUninstallAgentEntry = {
  agent: string
  /** Every file Tavro changes or deletes for this agent. */
  paths: TavroUninstallPath[]
  state: TavroUninstallEntryState
  /** One short line, e.g. "Permission denied". */
  detail: string | null
}

export type TavroUninstallHostEntry = {
  hostId: string
  label: string
  connected: boolean
  state: TavroUninstallEntryState
  detail: string | null
}

export type TavroUninstallSimpleEntry = {
  /** What the row shows on the right: a path, a command name, or a service label. */
  location: string
  state: TavroUninstallEntryState
  detail: string | null
}

/** What would change, and after a step runs, what did. Steps with nothing to do are null or empty. */
export type TavroUninstallPlan = {
  installKind: TavroUninstallInstallKind
  agents: TavroUninstallAgentEntry[]
  cliCommand: (TavroUninstallSimpleEntry & { commandName: string }) | null
  backgroundService: TavroUninstallSimpleEntry | null
  hookScripts: TavroUninstallSimpleEntry | null
  hosts: TavroUninstallHostEntry[]
  /** This machine's terminal daemon, present only while one is running; stopping it ends open terminals. */
  terminalDaemon: TavroUninstallSimpleEntry | null
  /** Set when another Tavro build (stable, RC or dev) still uses the shared hooks. */
  otherTavroBuildName: string | null
  /** The app bundle, AppImage or install folder to reveal, when there is one. */
  appPath: string | null
  /** The command that deletes the app when the OS needs one (Homebrew, apt, dnf). */
  removeAppCommand: string | null
}

export type TavroUninstallRunStepArgs = {
  step: TavroUninstallStep
  /** Retry only these agents or hosts. */
  only?: string[]
}

export type TavroUninstallFinishAction = 'quit' | 'reveal-app' | 'open-windows-uninstaller'
