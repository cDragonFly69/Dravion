import { homedir } from 'node:os'
import { join } from 'node:path'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createNodeServiceEnvironment } from '../../../../src/main/backend/node-service-environment.ts'
import { setAppEnvironment } from '../../../../src/shared/app-lifecycle/app-environment.ts'
import { runCodexAppServerSession } from '../../../../src/main/codex/app-server/codex-app-server-session.ts'
import { fetchCodexModelCatalogListing } from '../../../../src/main/codex/structured/catalog/codex-structured-model-catalog.ts'
import { CODEX_SHORT_LIVED_PROBE_APP_SERVER_ARGS } from '../../../../src/main/codex-cli/codex-read-only-app-server-args.ts'
import { runClaudeListing } from '../../../../src/main/claude/model-catalog/claude-model-catalog-probe.ts'
import {
  CLAUDE_MODEL_LIST_STDIN,
  parseClaudeModelList
} from '../../../../src/shared/agent-session/options/model-catalog/claude-model-list-probe.ts'

const codexCommand = process.env.CATALOG_CODEX_COMMAND ?? '/opt/homebrew/bin/codex'
const claudeCommand = process.env.CATALOG_CLAUDE_COMMAND ?? '/opt/homebrew/bin/claude'
const result = { timestamp: new Date().toISOString(), sources: [] }
const examples = (models) => models.slice(0, 8).map(({ id }) => id)
const temporary = await mkdtemp('/private/tmp/tavro-catalog-read-')
const { environment, runQuitHandlers } = createNodeServiceEnvironment({
  getPath: (name) => (name === 'exe' ? process.execPath : temporary),
  getAppPath: () => process.cwd(),
  getVersion: () => 'catalog-verification',
  isPackaged: () => false
})
setAppEnvironment(environment)

try {
  const listing = await runCodexAppServerSession(
    {
      command: codexCommand,
      args: ['-c', 'project_root_markers=[]', ...CODEX_SHORT_LIVED_PROBE_APP_SERVER_ARGS],
      cwd: '/private/tmp',
      cliPath: codexCommand,
      envToDelete: ['CODEX_HOME'],
      timeoutMs: 20_000
    },
    async (connection) => fetchCodexModelCatalogListing({ connection, deadlineMs: 15_000 })
  )
  result.sources.push({
    client: 'codex',
    interface: 'model/list',
    ok: true,
    complete: listing.complete,
    count: listing.models.length,
    examples: examples(listing.models)
  })
} catch (error) {
  result.sources.push({
    client: 'codex',
    interface: 'model/list',
    ok: false,
    errorKind: error.name,
    errorFrames: error.stack
      ?.split('\n')
      .filter((line) => /^\s*at /.test(line))
      .slice(0, 4)
  })
}

try {
  const output = await runClaudeListing(
    {
      resolveCommand: () => ({ command: claudeCommand, prefixArgs: [] }),
      resolveAuthPolicy: () => ({ account: 'system' })
    },
    {
      accountHomePath: join(homedir(), '.claude'),
      stdin: CLAUDE_MODEL_LIST_STDIN,
      site: 'model-picker-catalog-verification',
      cwd: '/private/tmp',
      signal: AbortSignal.timeout(20_000)
    }
  )
  const models = parseClaudeModelList(output)
  result.sources.push({
    client: 'claude',
    interface: 'list_models',
    ok: models.length > 0,
    count: models.length,
    examples: examples(models)
  })
} catch (error) {
  result.sources.push({
    client: 'claude',
    interface: 'list_models',
    ok: false,
    errorKind: error.name,
    errorFrames: error.stack
      ?.split('\n')
      .filter((line) => /^\s*at /.test(line))
      .slice(0, 4)
  })
}

await writeFile(
  new URL('./client-model-catalog.json', import.meta.url),
  `${JSON.stringify(result, null, 2)}\n`
)
console.log(JSON.stringify(result, null, 2))
runQuitHandlers()
await rm(temporary, { recursive: true, force: true })
