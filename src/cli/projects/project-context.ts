import type { ProjectContextSnapshot } from '../../shared/project-context/project-context-contract'
import type { AgentJournalRenderItem } from '../../shared/agent-session/journal/agent-session-journal-types'
import type { CommandHandler } from '../dispatch/dispatch'
import { getOptionalStringFlag, getRequiredStringFlag } from '../arguments/flags'
import { printResult } from '../output/command-result-output'

export const projectContextCommand: CommandHandler = async ({ flags, client, json }) => {
  const repoId = getRequiredStringFlag(flags, 'repo')
  const entryId = getOptionalStringFlag(flags, 'item')
  if (entryId) {
    const result = await client.call<{ item: AgentJournalRenderItem | null }>(
      'projectContext.source',
      { repoId, at: 'local', entryId }
    )
    printResult(result, json, (value) => JSON.stringify(value.item, null, 2))
    return
  }
  const result = await client.call<ProjectContextSnapshot>('projectContext.list', {
    repoId,
    at: 'local'
  })
  printResult(result, json, (value) =>
    [
      `${value.scope.name} · sharing ${value.enabled ? 'enabled' : 'disabled'}`,
      ...value.entries.map(
        (entry) => `${entry.id} [${entry.excluded ? 'excluded' : entry.status}] ${entry.summary}`
      )
    ].join('\n')
  )
}
