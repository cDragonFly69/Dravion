import {
  TAVROD_BUILD_TARGET_FILENAME,
  TAVROD_LAUNCHER_FILENAME,
  TAVROD_SERVER_ENTRY_FILENAME,
  TAVROD_NODE_RUNTIME_DIR_PREFIX,
  TAVROD_NODE_RUNTIME_MARKER_FILENAME,
  TAVROD_NODE_RUNTIME_POSIX_EXECUTABLE,
  TAVROD_RUNTIMES_DIRNAME,
  tavrodBunRuntimeFilename
} from '../../../shared/remote-runtime/tavrod-distribution/tavrod-artifacts'
import { assertPosixTavrodHost } from './tavrod-remote-host-support'
import { quotePosixShell } from '../../../shared/shell/launch/shell-argument-quoting'
import { joinRemotePath, type RemoteHostPlatform } from '../../ssh/remote-host/ssh-remote-platform'

// Assign the long slot path once to reduce command size on the wire.
function assignTavrodSlot(directory: string): string {
  return `tavrod_slot=${quotePosixShell(directory.replace(/\/+$/, ''))}; `
}

// Rollback must still accept legacy single-entry slots.
export function selectTavrodSlotEntryCommand(host: RemoteHostPlatform, directory: string): string {
  assertPosixTavrodHost(host)
  const server = `"$tavrod_slot"/${quotePosixShell(TAVROD_SERVER_ENTRY_FILENAME)}`
  const launcher = `"$tavrod_slot"/${quotePosixShell(TAVROD_LAUNCHER_FILENAME)}`
  return `${assignTavrodSlot(directory)}if [ -f ${server} ]; then tavrod_entry=${server}; else tavrod_entry=${launcher}; fi`
}

/** Set $tavrod_runtime or exit 78; callers decide what an absent marker means. */
export function tavrodNodeSlotRuntimeCommand(host: RemoteHostPlatform, directory: string): string {
  assertPosixTavrodHost(host)
  const nodeMarker = `"$tavrod_slot"/${quotePosixShell(TAVROD_NODE_RUNTIME_MARKER_FILENAME)}`
  const nodeRuntimePrefix = `"\${tavrod_slot%/*}"/${quotePosixShell(
    `${TAVROD_RUNTIMES_DIRNAME}/${TAVROD_NODE_RUNTIME_DIR_PREFIX}`
  )}`
  const nodeExecutable = quotePosixShell(`/${TAVROD_NODE_RUNTIME_POSIX_EXECUTABLE}`)
  return (
    `${assignTavrodSlot(directory)}tavrod_node_sha=$(cat ${nodeMarker}) || exit 78; ` +
    // The digest becomes a path segment; reject non-SHA256 values.
    // Leading ( keeps the case pattern parseable inside command substitution.
    'case "$tavrod_node_sha" in ("" | *[!0-9a-f]*) exit 78;; esac; ' +
    '[ "${#tavrod_node_sha}" -eq 64 ] || exit 78; ' +
    `tavrod_runtime=${nodeRuntimePrefix}"$tavrod_node_sha"${nodeExecutable}; ` +
    '[ -x "$tavrod_runtime" ] || exit 78; '
  )
}

/** Keeps address space small under RLIMIT_AS: undici's WASM memory otherwise reserves 4-9 GiB (#37538).
 * Caps any WASM memory in tavrod at 64 MiB. Pinned Node only: older host Node rejects the flag. */
const TAVROD_PINNED_NODE_FLAGS = '--disable-wasm-trap-handler --wasm-max-mem-pages=1024'

/** Also sets $tavrod_runtime_flags. Legacy host Node fallback must never hide an incomplete Node or Bun slot. */
export function selectTavrodSlotRuntimeCommand(
  host: RemoteHostPlatform,
  directory: string,
  legacyNodePath: string
): string {
  assertPosixTavrodHost(host)
  const nodeMarker = quotePosixShell(
    joinRemotePath(host, directory, TAVROD_NODE_RUNTIME_MARKER_FILENAME)
  )
  const runtime = quotePosixShell(joinRemotePath(host, directory, tavrodBunRuntimeFilename(host.os)))
  const target = quotePosixShell(joinRemotePath(host, directory, TAVROD_BUILD_TARGET_FILENAME))
  return (
    // One compound command: launch chains it with && after cd.
    `if [ -e ${nodeMarker} ]; then ${tavrodNodeSlotRuntimeCommand(host, directory)}` +
    `tavrod_runtime_flags=${quotePosixShell(TAVROD_PINNED_NODE_FLAGS)}; ` +
    `elif [ -e ${target} ] || [ -e ${runtime} ]; then ` +
    `[ -x ${runtime} ] || exit 78; tavrod_runtime=${runtime}; tavrod_runtime_flags=; ` +
    `else tavrod_runtime=${quotePosixShell(legacyNodePath)}; tavrod_runtime_flags=; fi`
  )
}
