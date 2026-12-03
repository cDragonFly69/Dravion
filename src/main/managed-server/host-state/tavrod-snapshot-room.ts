/** Check snapshot room before stopping a serving incumbent (#30491). */
import { tavrodRemoteBaseDir } from '../install/tavrod-remote-windows-node'
import { execTavrodRemoteOr } from '../install/tavrod-remote-runtime-control'
import {
  TAVROD_STATE_SNAPSHOT_DIR,
  type TavrodActivationRecord
} from '../activation/tavrod-activation-record'
import {
  tavrodSnapshotShortfallKb,
  tavrodSnapshotShortfallMessage,
  tavrodSnapshotSpaceCommand,
  parseTavrodSnapshotSpace
} from './tavrod-state-snapshot-space'
import { joinRemotePath } from '../../ssh/remote-host/ssh-remote-platform'
import { isUnconfirmedSshCommandTermination } from '../../ssh/remote-exec/remote-exec-command'
import type { TavrodSlotOptions } from '../activation/tavrod-recovery-slot'

export const TAVROD_SNAPSHOT_SPACE_INSUFFICIENT_CODE = 'tavrod_snapshot_space_insufficient'

export function tavrodSnapshotsRoot(options: Pick<TavrodSlotOptions, 'host' | 'remoteHome'>): string {
  return joinRemotePath(
    options.host,
    tavrodRemoteBaseDir(options.host, options.remoteHome),
    TAVROD_STATE_SNAPSHOT_DIR
  )
}

/** Unknown room proceeds to authoritative capture; return a refusal only for proven insufficient space. */
export async function tavrodSnapshotRoomRefusal(
  options: TavrodSlotOptions,
  record: TavrodActivationRecord,
  fullVersion: string
): Promise<string | null> {
  const baseDir = tavrodRemoteBaseDir(options.host, options.remoteHome)
  const command = tavrodSnapshotSpaceCommand(
    options.host,
    options.userDataDir,
    tavrodSnapshotsRoot(options),
    baseDir,
    record.snapshot ? [record.snapshot.dirName] : []
  )
  if (!command) {
    return null
  }
  const space = parseTavrodSnapshotSpace(await measureRoom(options, command))
  const shortfall = tavrodSnapshotShortfallKb(space)
  return space && shortfall !== null
    ? tavrodSnapshotShortfallMessage(space, shortfall, {
        userDataDir: options.userDataDir,
        baseDir,
        fullVersion,
        active: record.active
      })
    : null
}

async function measureRoom(options: TavrodSlotOptions, command: string): Promise<string> {
  try {
    return await execTavrodRemoteOr(options, command)
  } catch (error) {
    // Unconfirmed read-only cleanup leaves room unknown; capture decides, unless caller cancelled.
    if (isUnconfirmedSshCommandTermination(error) && !options.signal?.aborted) {
      return ''
    }
    throw error
  }
}
