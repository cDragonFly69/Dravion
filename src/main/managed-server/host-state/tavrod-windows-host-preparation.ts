// Stage pinned Node and a content-addressed host script so Windows operations share verified bytes without replacing running clients' code.
import { join } from 'node:path'
import { getAppEnvironment } from '../../../shared/app-lifecycle/app-environment'
import type { NodeRuntimeTarget } from '../../../shared/node-runtime/node-runtime-pin'
import { ensureRemoteTavrodNodeRuntime } from '../install/tavrod-remote-node-runtime'
import {
  installTavrodWindowsHostScript,
  tavrodRemoteBaseDir
} from '../install/tavrod-remote-windows-node'
import { materializeNodeRuntimeArchive } from '../../node-runtime/pinned-runtime-materializer'
import type { TavrodHostTransport } from '../install/tavrod-host-transport'
import { joinRemotePath, type RemoteHostPlatform } from '../../ssh/remote-host/ssh-remote-platform'

export async function prepareWindowsTavrodHost(options: {
  conn: TavrodHostTransport
  host: RemoteHostPlatform
  remoteHome: string
  serverTarget: NodeRuntimeTarget
  signal?: AbortSignal
}): Promise<void> {
  const baseDir = tavrodRemoteBaseDir(options.host, options.remoteHome)
  await ensureRemoteTavrodNodeRuntime({
    conn: options.conn,
    host: options.host,
    // The runtime store is a sibling of slots; only this synthetic slot's parent is used.
    slotDir: joinRemotePath(options.host, baseDir, 'tavrod-host'),
    target: options.serverTarget,
    archivePath: () =>
      materializeNodeRuntimeArchive(
        options.serverTarget,
        join(getAppEnvironment().getPath('userData'), 'tavrod-artifacts'),
        { signal: options.signal }
      ),
    signal: options.signal
  })
  await installTavrodWindowsHostScript(options, baseDir)
}
