import type { SshTarget } from '../../../shared/remote-runtime/ssh/ssh-types'
import type { WslTavrodHostTarget } from '../../wsl/tavrod/wsl-tavrod-host-target'
import type { RemoteInstallTransport } from './remote-install-transport'
import type { TavrodLaunchDetach } from './tavrod-remote-launch'

/** Only id/label have the same meaning across host kinds. */
export type TavrodHostTarget = SshTarget | WslTavrodHostTarget

export function isWslTavrodHostTarget(target: TavrodHostTarget): target is WslTavrodHostTarget {
  return 'kind' in target && target.kind === 'wsl'
}

export type TavrodHostTransport = RemoteInstallTransport & {
  getTarget(): TavrodHostTarget
  /** Absent on SSH, which detaches with nohup. */
  readonly tavrodLaunchDetach?: TavrodLaunchDetach
  /** Pass client-only host facts at launch; SSH adds none. */
  readonly tavrodLaunchEnv?: (
    launch: TavrodLaunchEnvRequest
  ) => Promise<readonly TavrodLaunchEnvEntry[]>
  /** WSL only: a transport whose every host command first runs the POSIX `fence` statement. */
  readonly withCommandFence?: (fence: string) => TavrodHostTransport
}

/** The slot being launched; entries only its own build understands must check the version. */
export type TavrodLaunchEnvRequest = { readonly fullVersion: string }

/** `keep-existing` applies the value only when the launching shell has none, so a user's own setting wins. */
export type TavrodLaunchEnvEntry = readonly [name: string, value: string, mode?: 'keep-existing']
