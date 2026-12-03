import { describe, expect, it } from 'vitest'
import type { TavrodTerminalCensus } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-terminal-census'
import { emptyTavrodActivationRecord } from '../activation/tavrod-activation-record'
import { CURRENT_TAVROD_DAEMON_PROTOCOL } from '../activation/tavrod-daemon-protocol-crossing'
import { planTavrodUpdate } from '../activation/tavrod-update-plan'
import { managedTavrodUpdateForce } from './tavrod-managed-update-decision'

// What a released tavrod answers when its daemon never started: no session or in-process count.
const OLDER_SERVER_UNCOUNTED: TavrodTerminalCensus = {
  liveSessions: null,
  startedSinceActivation: null,
  daemonProtocolVersion: null,
  answered: true
}

function planWith(force: ReturnType<typeof managedTavrodUpdateForce>) {
  return planTavrodUpdate({
    record: { ...emptyTavrodActivationRecord(), active: 'v1' },
    candidateVersion: 'v2',
    census: OLDER_SERVER_UNCOUNTED,
    candidateDaemonProtocol: CURRENT_TAVROD_DAEMON_PROTOCOL,
    // The candidate proved no daemon alive: the only terminals left run inside tavrod.
    hostDaemonProtocols: [],
    force
  })
}

describe('managedTavrodUpdateForce', () => {
  it('keeps a bare force (CLI --force) deferring over an uncounted census', () => {
    const force = managedTavrodUpdateForce({ force: true })
    expect(force).toBe('live-terminals')
    expect(planWith(force)).toMatchObject({ action: 'defer', forceable: true })
  })

  it('lets a confirmed force (CLI --force --yes) pass once no daemon is alive', () => {
    const force = managedTavrodUpdateForce({ force: true, endInProcessTerminals: true })
    expect(force).toBe(true)
    expect(planWith(force)).toMatchObject({ action: 'proceed', preservesLiveDaemon: false })
  })

  it('ignores the confirmation without force', () => {
    expect(managedTavrodUpdateForce({ force: false, endInProcessTerminals: true })).toBe(false)
    expect(managedTavrodUpdateForce({ endInProcessTerminals: true })).toBeUndefined()
  })

  it('keeps the desktop Update anyway levels', () => {
    expect(
      managedTavrodUpdateForce({
        force: true,
        pastLiveTerminals: { incumbentVersion: 'v1', uncounted: true }
      })
    ).toBe(true)
    expect(managedTavrodUpdateForce({ pastLiveTerminals: { incumbentVersion: 'v1' } })).toBe(
      'live-terminals'
    )
  })
})
