import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { randomUUID } from 'node:crypto'

if (process.argv.includes('--version')) {
  console.log('codex-cli 0.172.0')
  process.exit(0)
}
if (!process.argv.includes('app-server')) {
  process.exit(2)
}
const registryPath = process.env.ORCA_FREE_MODEL_STORE
const registry = () =>
  existsSync(registryPath) ? JSON.parse(readFileSync(registryPath, 'utf8')) : {}
const persist = (state) => writeFileSync(registryPath, JSON.stringify(state))
const reportPath = process.env.ORCA_CODEX_CONTRACT_REPORT_PATH
const setting = (name) =>
  process.argv.map((arg) => new RegExp(`^${name}=(.*)$`).exec(arg)?.[1]).findLast(Boolean)
const configuredProvider = setting('model_provider')
  ? JSON.parse(setting('model_provider'))
  : 'openai'
const endpoint = process.argv
  .map((arg) => /base_url=("(?:[^"\\]|\\.)*")/.exec(arg)?.[1])
  .findLast(Boolean)
let threadId
const report = {
  home: process.env.CODEX_HOME,
  provider: configuredProvider,
  endpoint: endpoint ? JSON.parse(endpoint) : undefined,
  sessionId: process.env.ORCA_AGENT_SESSION_ID,
  apiCredential: Boolean(process.env.ORCA_CC_SWITCH_API_KEY),
  ambientCredential: Boolean(process.env.OPENAI_API_KEY),
  methods: [],
  turns: []
}
const save = () => {
  if (reportPath && report.sessionId) {
    writeFileSync(reportPath, JSON.stringify(report))
  }
}
const send = (frame) => process.stdout.write(`${JSON.stringify(frame)}\n`)
const notify = (method, params) => send({ method, params: { threadId, ...params } })
save()
createInterface({ input: process.stdin }).on('line', (line) => {
  const frame = JSON.parse(line)
  if (!frame.method || frame.id === undefined) {
    return
  }
  const params = frame.params ?? {}
  const reply = (result) => send({ id: frame.id, result })
  const state = registry()
  report.methods.push(frame.method)
  save()
  switch (frame.method) {
    case 'initialize':
    case 'skills/extraRoots/set':
    case 'thread/unsubscribe':
      return reply({})
    case 'config/read':
      return reply({ config: { model_provider: configuredProvider, model: 'lane-model' } })
    case 'account/read':
      return reply({ account: null, requiresOpenaiAuth: false })
    case 'skills/list':
    case 'thread/backgroundTerminals/list':
      return reply({ data: [] })
    case 'model/list':
      return reply({
        data: [
          {
            model: 'lane-model',
            displayName: 'Lane model',
            isDefault: true,
            supportedReasoningEfforts: []
          }
        ],
        nextCursor: null
      })
    case 'thread/start':
    case 'thread/fork': {
      threadId = randomUUID()
      const prior = frame.method === 'thread/fork' ? state[params.threadId]?.turns : []
      state[threadId] = {
        provider: params.modelProvider ?? configuredProvider,
        model: params.model ?? 'lane-model',
        turns: prior ?? []
      }
      persist(state)
      return reply({
        thread: { id: threadId, historyMode: 'paginated' },
        model: state[threadId].model,
        modelProvider: state[threadId].provider
      })
    }
    case 'thread/resume': {
      const saved = state[params.threadId]
      if (!saved) {
        return send({
          id: frame.id,
          error: { code: -32600, message: `no rollout found for thread id ${params.threadId}` }
        })
      }
      if (params.modelProvider && params.modelProvider !== saved.provider) {
        return send({
          id: frame.id,
          error: {
            code: -32600,
            message: `failed to load configuration: Cannot change this thread's model provider from \`${saved.provider}\` to \`${params.modelProvider}\` on resume.`
          }
        })
      }
      threadId = params.threadId
      return reply({
        thread: { id: threadId, historyMode: 'paginated' },
        model: saved.model,
        modelProvider: saved.provider
      })
    }
    case 'thread/turns/list':
      return reply({
        data: (state[params.threadId]?.turns ?? [])
          .toReversed()
          .map((turn) => ({ ...turn, itemsView: params.itemsView })),
        nextCursor: null
      })
    case 'turn/start': {
      const id = randomUUID()
      const model = params.model ?? state[threadId].model
      report.turns.push({ threadId, model, input: params.input })
      save()
      const echo = {
        type: 'userMessage',
        id: `user-${id}`,
        clientId: params.clientUserMessageId,
        content: params.input
      }
      const answer = {
        type: 'agentMessage',
        id: `reply-${id}`,
        text: `Synthetic response: ${model}`,
        phase: 'final_answer'
      }
      const turn = {
        id,
        status: 'completed',
        items: [echo, answer],
        startedAt: Math.floor(Date.now() / 1000)
      }
      state[threadId].turns.push(turn)
      persist(state)
      reply({ turn: { id, status: 'inProgress' } })
      notify('thread/status/changed', { status: { type: 'active' } })
      notify('turn/started', { turn: { id, status: 'inProgress' } })
      for (const item of turn.items) {
        notify('item/started', { turnId: id, item })
        notify('item/completed', { turnId: id, item })
      }
      notify('turn/completed', { turn: { id, status: 'completed' } })
      notify('thread/status/changed', { status: { type: 'idle' } })
      return
    }
    default:
      return send({ id: frame.id, error: { code: -32601, message: 'method not found' } })
  }
})
process.stdin.on('end', () => process.exit(0))
setTimeout(() => process.exit(3), 180000).unref()
