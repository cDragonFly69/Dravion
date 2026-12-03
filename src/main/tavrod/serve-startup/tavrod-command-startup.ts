import { startTavrod } from '../host-runtime/tavrod-entry'
import process from 'node:process'
import { resolveTavrodInstallRoot } from '../host-runtime/tavrod-app-paths'
import { TAVROD_USAGE, parseArgs } from './tavrod-command-arguments'
import {
  installTavrodShutdownSignals,
  type TavrodShutdownTrigger
} from '../host-lifecycle/tavrod-lifecycle'
import { installTavrodProcessErrorGuards } from '../host-lifecycle/tavrod-process-error-guards'
import { installTavrodStopRequestListeners } from '../host-lifecycle/managed-stop/tavrod-stop-request-listener'
import { prepareTavrodManagedStop } from '../host-lifecycle/managed-stop/tavrod-managed-stop-admission'
import { bindTavrodIdleShutdown } from '../host-lifecycle/idle-exit/tavrod-managed-idle-exit-host'

export async function main(argv: string[] = process.argv.slice(2)): Promise<void> {
  const options = parseArgs(argv)
  if (options.help) {
    console.log(TAVROD_USAGE)
    return
  }
  let shutdownTrigger: TavrodShutdownTrigger | null = null
  // Fire-and-forget startup work can reject before its first await completes.
  installTavrodProcessErrorGuards(() => shutdownTrigger)
  const startup = startTavrod(options)
  const requestShutdown = installTavrodShutdownSignals(async () => (await startup).stop())
  shutdownTrigger = requestShutdown
  const handle = await startup
  // Stop requests must name the runtime/instance established by startup.
  installTavrodStopRequestListeners(() => requestShutdown('stop request'), {
    installRoot: resolveTavrodInstallRoot(),
    managedStop: handle.managedStop,
    beforeManagedStop: prepareTavrodManagedStop
  })
  bindTavrodIdleShutdown(requestShutdown)
}
