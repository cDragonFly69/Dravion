import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const root = resolve(process.argv[2] ?? process.cwd())
const source = (path: string) => import(pathToFileURL(resolve(root, path)).href)
const { openCodexStructuredSession } = await source('src/main/codex/structured/session-lifecycle/codex-structured-session-start.ts')
const { CodexAcquisitionRegistry } = await source('src/main/codex/structured/session-lifecycle/codex-structured-session-state.ts')
const { CodexSubagentExecutions } = await source('src/main/codex/structured/background-work/codex-subagent-executions.ts')
const { createCodexDispatchEchoes } = await source('src/main/codex/structured/turns/codex-structured-dispatch-echo.ts')
const { startNativeChatTextReveal, receiveNativeChatText } = await source('src/shared/native-chat/transcript/row-content/native-chat-text-reveal.ts')

async function measureCodex(name: string, options: { serviceTier?: string | null; visuals?: boolean; failFirst?: boolean; malformedFirst?: boolean; configuredTier?: string } = {}) {
  let reads = 0
  let openedConfig: unknown
  const connection = {
    pid: 1, closed: false, notify() {}, respond() {}, respondWithError() {}, async close() { return true },
    async request(method: string, params: any) {
      switch (method) {
        case 'initialize': case 'skills/extraRoots/set': return {}
        case 'config/read':
          reads++
          assert.deepEqual(params, { cwd: '/synthetic/project' })
          await new Promise(resolve => setTimeout(resolve, 120))
          if (reads === 1 && options.failFirst) throw new Error('controlled config read failure')
          if (reads === 1 && options.malformedFirst) return { config: { service_tier: 3 } }
          return { config: { sandbox_workspace_write: { writable_roots: ['/synthetic/project'] }, model: 'fixture-model', model_reasoning_effort: 'high', service_tier: options.configuredTier ?? 'fast' } }
        case 'thread/start':
          openedConfig = params.config
          return { thread: { id: 'fixture-thread', turns: [] }, model: 'fixture-model', reasoningEffort: 'high', ...(Object.hasOwn(options, 'serviceTier') ? { serviceTier: options.serviceTier } : {}) }
        case 'skills/list': return { data: [] }
        default: throw new Error(`Unexpected RPC: ${method}`)
      }
    }
  }
  const acquisitions = new CodexAcquisitionRegistry()
  const { attempt } = acquisitions.start('fixture-session')
  attempt.acquisitionGeneration = 'fixture-generation'
  const sessions = new Map()
  const launch = { command: '/synthetic/codex', args: [], cwd: '/synthetic/project', codexHome: null, resumeThreadId: null, ...(options.visuals === false ? {} : { visuals: { folder: '/synthetic/scratch', skill: { skillsRoot: '/synthetic/skills', pluginDir: '/synthetic/plugin' } } }) }
  const start = performance.now()
  await openCodexStructuredSession({
    input: { identity: { sessionId: 'fixture-session', workspaceId: 'fixture-workspace', hostId: 'local', agent: 'codex', providerHandle: null }, fence: 1, spawnToken: 'fixture-token' },
    deps: { resolveLaunch: async () => launch }, launch, account: undefined, sessions, acquisitions, attempt, connection, translator: null,
    dispatchEchoes: createCodexDispatchEchoes(), subagentExecutions: new CodexSubagentExecutions(), setPrimaryThreadId() {}, async forceCloseUnexpected() {}
  }, { sessionId: 'fixture-session', fence: 1, acquisitionGeneration: 'fixture-generation', signal: new AbortController().signal })
  const session = sessions.get('fixture-session')
  assert.equal(session.appliedTurnOptions.model, 'fixture-model')
  assert.equal(session.appliedTurnOptions.effort, 'high')
  const expectedTier = options.serviceTier === null ? 'default' : (options.serviceTier ?? options.configuredTier ?? 'fast')
  assert.equal(session.appliedTurnOptions.serviceTier, expectedTier)
  if (options.visuals !== false && !options.failFirst && !options.malformedFirst) assert.deepEqual((openedConfig as any)['sandbox_workspace_write.writable_roots'], ['/synthetic/project', '/synthetic/scratch'])
  acquisitions.close()
  return { name, elapsedMs: Math.round(performance.now() - start), configReads: reads, applied: session.appliedTurnOptions }
}

const codex = []
for (const [name, options] of [
  ['legacy-reply', {}], ['modern-reply', { serviceTier: 'fast' }],
  ['modern-default', { serviceTier: null }], ['no-visuals', { visuals: false }],
  ['retry-failure', { failFirst: true }], ['retry-invalid', { malformedFirst: true }],
  ['preserve-flex', { configuredTier: 'flex' }]
] as const) codex.push(await measureCodex(name, options))

const reveal = ['你', 'Hel', 'hello world'].map(text => {
  const first = startNativeChatTextReveal(text, true, undefined, true, 0)
  let state = first
  let visibleAt = 0
  while (state.shown === 0 && visibleAt < 500) {
    visibleAt += 10
    state = receiveNativeChatText(state, text, true, false, visibleAt)
  }
  const appended = receiveNativeChatText(state, text + ' and another word', true, false, visibleAt + 1)
  assert.equal(appended.source, text + ' and another word')
  assert.ok(appended.shown >= state.shown)
  assert.ok(appended.arrivals.length > 0)
  const reduced = receiveNativeChatText(appended, appended.source, true, true, visibleAt + 2)
  assert.equal(reduced.shown, reduced.source.length)
  return { text, firstShown: first.shown, firstVisibleAtMs: visibleAt, laterChunksStillPaced: true }
})
console.log(JSON.stringify({ kind: 'controlled-RPC-and-text-state', realModelCalls: 0, rpcDelayMs: 120, codex, reveal }, null, 2))
