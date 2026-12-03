import type { TavrodManagedRestartResult } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import {
  tavrodLaunchSshSessionProbeCommand,
  parseTavrodLaunchSshSession,
  recordsTavrodLaunchSshSession,
  type TavrodLaunchSshSession
} from '../install/tavrod-launch-ssh-session'
import { withManagedTavrodLifecycle } from './tavrod-managed-lifecycle'
import {
  managedTavrodInstallDir,
  managedTavrodSlot,
  requireManagedTavrodEnvironment,
  requireManagedTavrodInfrastructure,
  resolveLinkedTavrodContext
} from './tavrod-managed-runtime-context'
import { resolveTavrodRemoteContext } from '../install/tavrod-remote-context'

import { rebuildTavrodManagedTunnel } from './tavrod-managed-tunnel'
import { wakeStoppedManagedTavrod } from './tavrod-managed-wake'
import { tavrodSlotDir } from '../activation/tavrod-recovery-slot'
import { execTavrodRemote } from '../install/tavrod-remote-runtime-control'
import { collectManagedTerminalCensus } from './tavrod-terminal-census-client'
import { updateTerminalCounts } from '../activation/tavrod-fenced-stop'
import { stopIdleTavrodForRestart } from './tavrod-idle-restart-stop'

export async function readManagedTavrodLaunchSshSession(
  userDataPath: string,
  environmentId: string
): Promise<TavrodLaunchSshSession> {
  const { deployment } = await requireManagedTavrodEnvironment(userDataPath, environmentId)
  const { connectionManager, targetStore } = requireManagedTavrodInfrastructure()
  const target = targetStore.getTarget(deployment.sshTargetId)
  // Background checks must not reconnect hosts the user left.
  const connection =
    target && connectionManager.getState(target.id)?.status === 'connected'
      ? (connectionManager.getConnection(target.id) ?? null)
      : null
  if (!target || !connection) {
    return 'unverifiable'
  }
  const context = await resolveTavrodRemoteContext(target, connection)
  if (!recordsTavrodLaunchSshSession(context.host)) {
    return 'not-applicable'
  }
  const active = context.activationRecord.active
  if (!active) {
    return 'not-recorded'
  }
  return parseTavrodLaunchSshSession(
    await execTavrodRemote(
      { conn: context.connection, host: context.host },
      tavrodLaunchSshSessionProbeCommand(
        context.host,
        managedTavrodInstallDir(context, active),
        context.userDataDir
      )
    )
  )
}

/** Restart only without terminals: surviving daemons retain the old SSH-session attribution. */
export async function restartManagedTavrodEnvironment(
  userDataPath: string,
  selector: string
): Promise<TavrodManagedRestartResult> {
  return await withManagedTavrodLifecycle(
    userDataPath,
    selector,
    async ({ environment, deployment }) => {
      const context = await resolveLinkedTavrodContext(environment, deployment)
      if (!context.activationRecord.active) {
        return { outcome: 'not-restarted', reason: 'This host has no activated Tavro server.' }
      }
      const counts = updateTerminalCounts((options) =>
        collectManagedTerminalCensus(
          userDataPath,
          environment,
          context.activationRecord,
          undefined,
          options
        )
      )
      // Reject live terminals before waiting for the host lock.
      const census = await counts.countFirst()
      if (census.liveSessions !== 0) {
        return { outcome: 'terminals-running', liveSessions: census.liveSessions }
      }
      const slot = managedTavrodSlot(context, deployment.remotePort)
      const stopped = await stopIdleTavrodForRestart(slot, counts)
      if (stopped.state === 'terminals-running') {
        return { outcome: 'terminals-running', liveSessions: stopped.liveSessions }
      }
      if (stopped.state === 'kept') {
        return { outcome: 'not-restarted', reason: stopped.reason }
      }
      // Wake even when daemon retirement failed: the stopped server cannot serve clients.
      const wake = await wakeStoppedManagedTavrod(slot)
      if (wake.outcome !== 'started' && wake.outcome !== 'serving') {
        return {
          outcome: 'not-restarted',
          reason:
            wake.outcome === 'recovery-refused'
              ? wake.reason
              : `This host’s Tavro server stopped but did not start again (${wake.outcome}); reconnect to start it.`
        }
      }
      // Restart may bind a different port than the existing forward.
      await rebuildTavrodManagedTunnel(userDataPath, environment.id)
      const dir = tavrodSlotDir(slot, stopped.version)
      if (stopped.state === 'daemon-kept') {
        // A retained daemon keeps old attribution, so preserve the warning.
        return { outcome: 'not-restarted', reason: stopped.reason }
      }
      const session = parseTavrodLaunchSshSession(
        await execTavrodRemote(
          slot,
          tavrodLaunchSshSessionProbeCommand(slot.host, dir, slot.userDataDir)
        )
      )
      if (session === 'exited') {
        return {
          outcome: 'not-restarted',
          reason:
            'This host’s Tavro server restarted, but its terminals still belong to an SSH session ' +
            'that has ended: its terminal daemon was still running, or this connection opens a ' +
            'new SSH session for each command. Turn on SSH connection reuse for this host if ' +
            'it is off, then restart again.'
        }
      }
      return { outcome: 'restarted', environmentId: environment.id }
    }
  )
}
