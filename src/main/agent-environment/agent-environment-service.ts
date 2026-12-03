import { homedir } from 'node:os'
import { join } from 'node:path'
import type {
  AgentEnvironmentAgent,
  AgentEnvironmentStatus
} from '../../shared/agent-environment/agent-environment-types'
import { createSystemEnvironmentAdapter } from './system-environment-adapter'
import { SystemEnvironmentTransaction } from './system-environment-transaction'
import { AgentEnvironmentCache } from './agent-environment-cache'
import {
  agentEnvironmentRouteSignature,
  checkAgentEnvironmentNetwork
} from './agent-environment-network'
import { buildAgentEnvironmentReport } from './agent-environment-report'

const MAX_CONFIGURATION_REPORT_AGE_MS = 15 * 60_000

export class AgentEnvironmentService {
  private readonly checks = new Map<AgentEnvironmentAgent, Promise<AgentEnvironmentStatus>>()

  constructor(
    private readonly adapter = createSystemEnvironmentAdapter(),
    private readonly transaction = new SystemEnvironmentTransaction({ adapter }),
    private readonly cache = new AgentEnvironmentCache(
      join(homedir(), '.tavro', 'agent-environment', 'reports')
    ),
    private readonly network = {
      check: checkAgentEnvironmentNetwork,
      signature: agentEnvironmentRouteSignature
    }
  ) {}

  async status(agent: AgentEnvironmentAgent): Promise<AgentEnvironmentStatus> {
    const restore = await this.transaction.status()
    try {
      return { report: (await this.cache.read(agent))?.report ?? null, restore }
    } catch {
      return {
        report: null,
        restore,
        reportError: 'The saved environment check could not be read. Run the check again.'
      }
    }
  }

  check(agent: AgentEnvironmentAgent): Promise<AgentEnvironmentStatus> {
    const pending = this.checks.get(agent)
    if (pending) {
      return pending
    }
    const operation = (async () => {
      const network = await this.network.check(agent)
      const report = buildAgentEnvironmentReport(agent, await this.adapter.read(), network)
      await this.cache.transact(agent, async () => {
        await this.cache.write(agent, { version: 1, report, network })
      })
      return { report, restore: await this.transaction.status() }
    })().finally(() => this.checks.delete(agent))
    this.checks.set(agent, operation)
    return operation
  }

  async apply(agent: AgentEnvironmentAgent, reportId: string): Promise<AgentEnvironmentStatus> {
    const cached = await this.cache.read(agent)
    if (
      !cached ||
      cached.report.id !== reportId ||
      Date.now() - cached.report.checkedAt > MAX_CONFIGURATION_REPORT_AGE_MS ||
      cached.report.checkedAt > Date.now()
    ) {
      throw new Error('The environment check is outdated. Run the check again before configuring.')
    }
    if (
      !cached.network.sameRoute ||
      !cached.network.routeSignature ||
      cached.report.changes.length === 0
    ) {
      throw new Error('There are no verified system settings to configure.')
    }
    if ((await this.network.signature(agent)) !== cached.network.routeSignature) {
      throw new Error('The network route changed. Run the environment check again.')
    }
    await this.transaction.apply(agent, cached.report.changes)
    if ((await this.network.signature(agent)) !== cached.network.routeSignature) {
      throw new Error(
        'The network route changed during configuration. The restore record is available; check again.'
      )
    }
    return this.refreshSystemStatus(agent)
  }

  async restore(agent: AgentEnvironmentAgent, id: string): Promise<AgentEnvironmentStatus> {
    await this.transaction.restore(id)
    return this.refreshSystemStatus(agent)
  }

  private async refreshSystemStatus(agent: AgentEnvironmentAgent): Promise<AgentEnvironmentStatus> {
    try {
      await this.cache.transact(agent, async () => {
        const cached = await this.cache.read(agent)
        if (!cached) {
          return
        }
        const report = buildAgentEnvironmentReport(
          agent,
          await this.adapter.read(),
          cached.network,
          cached.report.checkedAt
        )
        await this.cache.write(agent, { ...cached, report })
      })
    } catch {
      return {
        report: null,
        restore: await this.transaction.status(),
        reportError:
          'System preferences were updated, but the saved check could not be refreshed. Run the check again.'
      }
    }
    return this.status(agent)
  }
}

let service: AgentEnvironmentService | undefined
export function getAgentEnvironmentService(): AgentEnvironmentService {
  return (service ??= new AgentEnvironmentService())
}
