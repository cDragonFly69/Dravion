import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { createPickerElectronFixture } from '../2026-11-28-model-picker-repair/picker-electron-fixture'

export function createProjectContextFixture(root: string, build: string, temporary: string) {
  const fixture = createPickerElectronFixture(root, build, temporary)
  const codexPath = path.join(temporary, 'codex-scripted-cli.mjs')
  let codex = readFileSync(codexPath, 'utf8')
  assert.ok(codex.includes('async function runTurn(clientUserMessageId) {'))
  const start = codex.indexOf('async function runTurn(clientUserMessageId) {')
  const end = codex.indexOf('createInterface({ input: process.stdin })', start)
  assert.ok(end > start)
  codex =
    codex.slice(0, start) +
    `async function runTurn(clientUserMessageId) {
    notify('thread/status/changed', { status: { type: 'active' } });
    notify('turn/started', { turn: { id: turnId, status: 'inProgress' } });
    const echo = { type: 'userMessage', id: 'user-' + turnId, clientId: clientUserMessageId, content: [] };
    notify('item/started', { turnId, item: echo });
    notify('item/completed', { turnId, item: echo });
    notify('item/completed', { turnId, item: { type: 'commandExecution', id: 'test-' + turnId, command: 'pnpm test', cwd: process.cwd(), status: 'completed', exitCode: 0, aggregatedOutput: 'Synthetic fixture process receipt: 7 tests passed.' } });
    notify('item/completed', { turnId, item: { type: 'agentMessage', id: 'reply-' + turnId, text: 'Synthetic Codex acknowledgement.' } });
    endTurn('completed');
  }
  ` +
    codex.slice(end)
  codex = codex
    .replace("const turnId = 'wsl-lane-codex-turn'", "let turnId = 'context-turn-0'")
    .replace(
      "case 'turn/start':",
      "case 'turn/start':\n      turnId = 'context-turn-' + (report.turnInputs.length + 1)"
    )
  writeFileSync(codexPath, codex)
  const claudePath = path.join(temporary, 'claude-scripted-cli.mjs')
  let claude = readFileSync(claudePath, 'utf8')
  const scenarioLine =
    "const scenario = scenarioPath ? JSON.parse(readFileSync(scenarioPath, 'utf8')) : { steps: [] }"
  assert.ok(claude.includes(scenarioLine))
  claude = claude.replace(
    scenarioLine,
    `
  if (!process.argv.includes('stream-json')) { process.stdout.write('Project context verification\\n'); process.exit(0); }
  const sessionIndex = process.argv.indexOf('--session-id');
  const sessionId = process.argv.find((argument) => argument.startsWith('--session-id='))?.slice('--session-id='.length) ?? (sessionIndex >= 0 ? process.argv[sessionIndex + 1] : '594bf897-8310-4e49-b818-920926441254');
  const scenario = { steps: [
    { awaitControlRequest: 'initialize' },
    { emit: { type: 'system', subtype: 'init', session_id: sessionId, model: 'fixture-fable', tools: [] } },
    { awaitUserMessage: true },
    { emit: { type: 'assistant', session_id: sessionId, uuid: 'fixture-answer', parent_tool_use_id: null, message: { id: 'fixture-message', role: 'assistant', model: 'fixture-fable', content: [{ type: 'text', text: '可能是缓存导致分页异常，尚未验证。' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } } } },
    { emit: { type: 'result', subtype: 'success', session_id: sessionId, uuid: 'fixture-result', is_error: false, result: 'Synthetic Claude acknowledgement.', duration_ms: 1, duration_api_ms: 1, num_turns: 1, total_cost_usd: 0, usage: { input_tokens: 1, output_tokens: 1 } } },
    { awaitFile: { path: ${JSON.stringify(path.join(temporary, 'never-exit-before-cleanup'))}, timeoutMs: 180000 } }
  ] };
  `
  )
  writeFileSync(claudePath, claude)
  const seedPath = path.join(fixture.profile, 'orca-data.json')
  const seed = JSON.parse(readFileSync(seedPath, 'utf8'))
  seed.settings.pluginSystemEnabled = false
  writeFileSync(seedPath, JSON.stringify(seed))
  return fixture
}
