/** Whether any process runs from an tavrod slot: its server, or a terminal daemon a candidate spawned there, which outlives the candidate's stop. */
import { quotePosixShell } from '../../../shared/shell/launch/shell-argument-quoting'
import { posixProcessArgsShellFunction } from '../../managed-server/install/tavrod-remote-host-support'
import { isTavrodInstallDirLive } from '../../managed-server/install/tavrod-remote-gc'
import {
  execCommand,
  isUnconfirmedSshCommandTermination
} from '../../ssh/remote-exec/remote-exec-command'
import { joinRemotePath, type RemoteHostPlatform } from '../../ssh/remote-host/ssh-remote-platform'
import type { TavrodSlotOptions } from '../../managed-server/activation/tavrod-recovery-slot'

// Every shell running this probe carries it in argv, so the probe never counts itself.
const PROBE_MARKER = '__TAVRO_SLOT_PROCESS_PROBE__'

/** Prints LIVE, DEAD or UNKNOWN; anything unreadable is UNKNOWN. */
export function wslTavrodSlotProcessProbeCommand(
  host: RemoteHostPlatform,
  slotDir: string,
  userDataDir: string
): string {
  const slot = quotePosixShell(`${slotDir.replace(/\/+$/u, '')}/`)
  const daemonDir = quotePosixShell(joinRemotePath(host, userDataDir, 'daemon'))
  const inSlot =
    'grep -F -e "$tavrod_slot" -e "$tavrod_real/" | ' + `grep -vF -- ${PROBE_MARKER} | grep -q .`
  return [
    `tavrod_slot=${slot}; tavrod_ddir=${daemonDir}; : ${PROBE_MARKER};`,
    // Node realpaths its entry, so a daemon behind a symlinked home names the resolved slot.
    'tavrod_real=$(cd "$tavrod_slot" 2>/dev/null && pwd -P) && [ -n "$tavrod_real" ] || { echo UNKNOWN; exit 0; };',
    posixProcessArgsShellFunction(),
    // A live daemon whose pid file names it must be identified, not skipped.
    'for tavrod_df in "$tavrod_ddir"/daemon-v*.pid; do [ -f "$tavrod_df" ] || continue;',
    'tavrod_dp=$(sed -n \'s/.*"pid":\\([0-9][0-9]*\\).*/\\1/p\' "$tavrod_df" | head -n 1);',
    '[ -n "$tavrod_dp" ] || continue; kill -0 "$tavrod_dp" 2>/dev/null || continue;',
    'tavrod_da=$(tavrod_args "$tavrod_dp") || { echo UNKNOWN; exit 0; };',
    `printf '%s\\n' "$tavrod_da" | ${inSlot} && { echo LIVE; exit 0; };`,
    'done;',
    // Capture first so the filters below never list themselves.
    'if tavrod_all=$(ps -ww -eo args= 2>/dev/null) && [ -n "$tavrod_all" ]; then :;',
    'elif [ -r /proc/self/cmdline ]; then',
    'tavrod_all=$(for tavrod_p in /proc/[0-9]*; do tr "\\000" " " < "$tavrod_p/cmdline" 2>/dev/null; echo; done);',
    'else echo UNKNOWN; exit 0; fi;',
    `if printf '%s\\n' "$tavrod_all" | ${inSlot}; then echo LIVE; else echo DEAD; fi`
  ].join(' ')
}

/** True unless both the server's pid file and a process scan prove nothing runs from the slot. */
export async function isWslTavrodSlotInUse(
  slot: TavrodSlotOptions,
  slotDir: string
): Promise<boolean> {
  if (await isTavrodInstallDirLive(slot, slotDir)) {
    return true
  }
  try {
    const answer = await execCommand(
      slot.conn,
      wslTavrodSlotProcessProbeCommand(slot.host, slotDir, slot.userDataDir),
      { wrapCommand: true, signal: slot.signal }
    )
    return answer.trim().split('\n').at(-1)?.trim() !== 'DEAD'
  } catch (error) {
    if (isUnconfirmedSshCommandTermination(error)) {
      throw error
    }
    return true
  }
}
