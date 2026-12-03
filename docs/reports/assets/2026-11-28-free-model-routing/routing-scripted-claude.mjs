import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { createInterface } from 'node:readline'
if (process.argv.includes('--version')) {
  console.log('2.1.258 (Claude Code)')
  process.exit(0)
}
const value = (flag) => {
  const equals = process.argv.find((arg) => arg.startsWith(`${flag}=`))
  if (equals) {
    return equals.slice(flag.length + 1)
  }
  const index = process.argv.indexOf(flag)
  return index === -1 ? undefined : process.argv[index + 1]
}
const resume = value('--resume')
const sessionId = resume ?? value('--session-id') ?? randomUUID()
let model = value('--model') ?? process.env.ANTHROPIC_MODEL ?? 'sonnet'
const home = process.env.CLAUDE_CONFIG_DIR
const bucket = join(home, 'projects', process.cwd().replace(/[^a-zA-Z0-9]/g, '-'))
mkdirSync(bucket, { recursive: true })
const transcript = join(bucket, `${sessionId}.jsonl`)
const report = {
  home,
  sessionId: process.env.ORCA_AGENT_SESSION_ID,
  nativeId: sessionId,
  resume,
  historyPresent: existsSync(transcript),
  apiCredential: Boolean(process.env.ANTHROPIC_AUTH_TOKEN || process.env.ANTHROPIC_API_KEY),
  endpoint: process.env.ANTHROPIC_BASE_URL,
  turns: []
}
const save = () => {
  if (process.env.ORCA_SDK_CONTRACT_REPORT_PATH && report.sessionId) {
    writeFileSync(process.env.ORCA_SDK_CONTRACT_REPORT_PATH, JSON.stringify(report))
  }
}
const emit = (frame) =>
  process.stdout.write(`${JSON.stringify({ session_id: sessionId, ...frame })}\n`)
save()
createInterface({ input: process.stdin }).on('line', (line) => {
  const frame = JSON.parse(line)
  if (frame.type === 'control_request') {
    if (frame.request.subtype === 'set_model') {
      model = frame.request.model
    }
    emit({
      type: 'control_response',
      response: {
        subtype: 'success',
        request_id: frame.request_id,
        response: { commands: [], models: [], account: { tokenSource: 'oauth' } }
      }
    })
    return
  }
  if (frame.type !== 'user') {
    return
  }
  if (resume && !existsSync(transcript)) {
    process.stderr.write('Synthetic CLI missing resumed transcript\n')
    process.exit(1)
  }
  report.turns.push({
    model,
    historyBytes: existsSync(transcript) ? readFileSync(transcript).length : 0
  })
  save()
  emit({
    type: 'system',
    subtype: 'init',
    uuid: randomUUID(),
    model,
    permissionMode: 'default',
    cwd: process.cwd(),
    tools: [],
    mcp_servers: []
  })
  const userId = frame.uuid ?? randomUUID()
  const user = {
    type: 'user',
    uuid: userId,
    message: frame.message,
    parentUuid: null,
    sessionId,
    cwd: process.cwd(),
    timestamp: new Date().toISOString()
  }
  appendFileSync(transcript, `${JSON.stringify(user)}\n`)
  emit({ ...user, session_id: sessionId })
  const assistant = {
    type: 'assistant',
    uuid: randomUUID(),
    parentUuid: userId,
    sessionId,
    cwd: process.cwd(),
    timestamp: new Date().toISOString(),
    parent_tool_use_id: null,
    message: {
      id: randomUUID(),
      model,
      role: 'assistant',
      content: [{ type: 'text', text: `Synthetic Claude response: ${model}` }],
      stop_reason: 'end_turn',
      usage: { input_tokens: 1, output_tokens: 1 }
    }
  }
  appendFileSync(transcript, `${JSON.stringify(assistant)}\n`)
  emit(assistant)
  emit({
    type: 'result',
    subtype: 'success',
    is_error: false,
    result: `Synthetic Claude response: ${model}`,
    user_message_uuid: userId,
    uuid: randomUUID(),
    duration_ms: 1,
    duration_api_ms: 1,
    num_turns: 1,
    total_cost_usd: 0,
    usage: { input_tokens: 1, output_tokens: 1 }
  })
})
process.stdin.on('end', () => process.exit(0))
setTimeout(() => process.exit(3), 180000).unref()
