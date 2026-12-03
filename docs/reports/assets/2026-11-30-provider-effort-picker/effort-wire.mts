import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createNodeServiceEnvironment } from '../../../../src/main/backend/node-service-environment'
import { setAppEnvironment } from '../../../../src/shared/app-lifecycle/app-environment'
import { openCodexAppServerConnection } from '../../../../src/main/codex/app-server/codex-app-server-connection'
import { createCodexDispatchEchoes } from '../../../../src/main/codex/structured/turns/codex-structured-dispatch-echo'
import { startCodexTurn } from '../../../../src/main/codex/structured/turns/codex-structured-turn-start'
import { createCodexTurnOpenWaits } from '../../../../src/main/codex/structured/turns/codex-structured-turn-open-wait'
import { captureStructuredExecutionOptions } from '../../../../src/main/native-chat/agent-session-wire/options/structured-agent-session-execution-options'
import { claudeAndCodexAgents } from '../../../../src/main/native-chat/agent-session-wire/providers/testing/structured-agent-session-adapter-router.test-fixture'

const model = 'gpt-6.1-sol'
const providerId = 'ccs-7b839dc79ac28542850d842330a42aa885f6318f225db7a16c7ac45e834f237b5'
const agents = claudeAndCodexAgents()
const temporary = mkdtempSync(path.join(tmpdir(), 'tavro-effort-wire-'))
const { environment, runQuitHandlers } = createNodeServiceEnvironment({
  getPath: (name) => {
    if (name === 'userData') {
      return temporary
    }
    if (name !== 'exe') {
      throw new Error(`Unexpected fixture path request: ${name}`)
    }
    return process.execPath
  },
  getAppPath: () => process.cwd(),
  getVersion: () => '0.0.0',
  isPackaged: () => false
})
setAppEnvironment(environment)

// A local child reads the production JSON-RPC transport's stdin and reports the options it received.
const child = [
  "const { createInterface } = require('node:readline')",
  'const send = (frame) => console.log(JSON.stringify(frame))',
  "createInterface({ input: process.stdin }).on('line', (line) => {",
  '  const frame = JSON.parse(line)',
  '  if (frame.id === undefined) return',
  "  if (frame.method === 'turn/start') {",
  '    const { model, effort, serviceTier, collaborationMode } = frame.params',
  "    send({ method: 'fixture/received', params: { model, effort: effort ?? null, serviceTier, reasoningEffort: collaborationMode.settings.reasoning_effort } })",
  '  }',
  "  send({ id: frame.id, result: { turn: { id: 'fixture-turn' } } })",
  '})'
].join('\n')

async function receive(effort: string | undefined, serviceTier: string) {
  const ccSwitchRoute = { app: 'codex' as const, providerId, model, ...(effort ? { effort } : {}) }
  const captured = captureStructuredExecutionOptions({
    agent: 'codex',
    agents,
    ccSwitchRoute,
    persistedOptions: { serviceTier }
  })
  assert.ok('options' in captured)
  const received: unknown[] = []
  const connection = await openCodexAppServerConnection(
    { command: process.execPath, args: ['--eval', child] },
    {
      onNotification(method, params) {
        assert.equal(method, 'fixture/received')
        received.push(params)
      }
    }
  )
  try {
    const answer = await startCodexTurn(
      {
        connection,
        threadId: 'fixture-thread',
        options: new Map(),
        dispatchEchoes: createCodexDispatchEchoes(),
        turnOpenWaits: createCodexTurnOpenWaits()
      },
      {
        clientMessageId: 'fixture-input',
        body: { kind: 'message', role: 'user', blocks: [{ type: 'text', text: 'Fixture input' }] },
        turnOptions: captured.options
      }
    )
    assert.deepEqual(answer, { turnId: 'fixture-turn', via: 'start' })
    assert.equal(received.length, 1)
    return received[0]
  } finally {
    assert.equal(await connection.close(), true)
  }
}

try {
  const received = [await receive('high', 'fast'), await receive(undefined, 'default')]
  assert.deepEqual(received, [
    { model, effort: 'high', serviceTier: 'fast', reasoningEffort: 'high' },
    { model, effort: null, serviceTier: 'default', reasoningEffort: null }
  ])
  console.log(
    JSON.stringify({ passed: true, transport: 'Codex app-server stdin', received }, null, 2)
  )
} finally {
  runQuitHandlers()
  rmSync(temporary, { recursive: true, force: true })
}
