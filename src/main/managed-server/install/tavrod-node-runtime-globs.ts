import {
  TAVROD_NODE_RUNTIME_DIR_PREFIX,
  TAVROD_NODE_RUNTIME_POSIX_EXECUTABLE,
  TAVROD_RUNTIMES_DIRNAME
} from '../../../shared/remote-runtime/tavrod-distribution/tavrod-artifacts'
import { quotePosixShell } from '../../../shared/shell/launch/shell-argument-quoting'
import { RELAY_REMOTE_DIR } from './remote-install-root'
import { TAVROD_MACHINE_HOMES_DIRNAME } from '../host-state/tavrod-machine-home'

/** POSIX shell glob words for tavrod's pinned Node runtimes; machine homes may hold other architectures, so callers must self-test each match. */
export function tavrodPosixNodeRuntimeGlobs(): [string, string] {
  const store = `${RELAY_REMOTE_DIR}/${TAVROD_RUNTIMES_DIRNAME}/${TAVROD_NODE_RUNTIME_DIR_PREFIX}`
  const executable = `/${TAVROD_NODE_RUNTIME_POSIX_EXECUTABLE}`
  const machineStores = `${RELAY_REMOTE_DIR}/${TAVROD_MACHINE_HOMES_DIRNAME}/`
  return [
    `"$HOME"/${quotePosixShell(store)}*${quotePosixShell(executable)}`,
    `"$HOME"/${quotePosixShell(machineStores)}*/${quotePosixShell(store)}*${quotePosixShell(executable)}`
  ]
}
