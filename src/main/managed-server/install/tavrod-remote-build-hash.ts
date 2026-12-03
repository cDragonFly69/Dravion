import { TAVROD_LAUNCHER_FILENAME } from '../../../shared/remote-runtime/tavrod-distribution/tavrod-artifacts'
import { quotePosixShell } from '../../../shared/shell/launch/shell-argument-quoting'
import { execTavrodRemote, type TavrodRemoteExecTarget } from './tavrod-remote-runtime-control'
import { tavrodWindowsSlotOpCommand } from './tavrod-remote-windows-node'
import { TAVROD_BUILD_HASH_MARKER as BUILD_HASH_MARKER } from '../host-state/tavrod-windows-host-script'
import {
  isWindowsRemoteHost,
  joinRemotePath,
  type RemoteHostPlatform
} from '../../ssh/remote-host/ssh-remote-platform'

export async function readRemoteTavrodBuildHash(
  target: TavrodRemoteExecTarget,
  remoteInstallDir: string
): Promise<string> {
  const output = await execTavrodRemote(
    target,
    remoteTavrodBuildHashCommand(target.host, remoteInstallDir)
  )
  const match = output.match(new RegExp(`${BUILD_HASH_MARKER}\\s+([a-fA-F0-9]{16})`, 'u'))
  if (!match?.[1]) {
    throw new Error('Could not verify the installed tavrod build hash.')
  }
  return match[1].toLowerCase()
}

export function remoteTavrodBuildHashCommand(
  host: RemoteHostPlatform,
  remoteInstallDir: string
): string {
  if (isWindowsRemoteHost(host)) {
    return tavrodWindowsSlotOpCommand(host, remoteInstallDir, 'build-hash', [
      joinRemotePath(host, remoteInstallDir, TAVROD_LAUNCHER_FILENAME)
    ])
  }
  const path = quotePosixShell(joinRemotePath(host, remoteInstallDir, TAVROD_LAUNCHER_FILENAME))
  // GNU/BusyBox provide sha256sum, macOS shasum; both print the digest first.
  return [
    `[ -f ${path} ] && [ -r ${path} ] || exit 1;`,
    `tavro_hash=$(if command -v sha256sum >/dev/null 2>&1; then sha256sum ${path} | awk '{print $1}';`,
    `elif command -v shasum >/dev/null 2>&1; then shasum -a 256 ${path} | awk '{print $1}'; fi);`,
    `case "$tavro_hash" in [0-9a-fA-F][0-9a-fA-F]*) printf '%s %.16s\\n' ${quotePosixShell(BUILD_HASH_MARKER)} "$tavro_hash";; esac`
  ].join(' ')
}
