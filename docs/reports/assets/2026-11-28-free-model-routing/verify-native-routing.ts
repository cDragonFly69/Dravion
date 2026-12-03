import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { gunzipSync, zstdDecompressSync } from 'node:zlib'
import { openCodexThread } from '../../../../src/main/codex/structured/threads/codex-structured-thread-open'
import { CodexAppServerRequestError } from '../../../../src/main/codex/app-server/codex-app-server-request-error'

type Reply = { turn?: { id: string; status: string; error?: unknown }; [key: string]: unknown }
type RequestEvidence = {
  provider?: string
  path?: string
  model: string
  authorizationMatches: boolean
  input: unknown
}

async function main() {
  const evidence = import.meta.dirname
  const temporary = mkdtempSync('/private/tmp/dravion-native-routing-')
  const record: {
    passed: boolean
    requests: RequestEvidence[]
    checks: unknown[]
    [key: string]: unknown
  } = {
    passed: false,
    realModelRequests: 0,
    requests: [],
    checks: [],
    boundary:
      'Installed Codex CLI and production openCodexThread; loopback HTTP/SSE only, synthetic credentials, isolated HOME.'
  }
  const server = createServer(async (request, response) => {
    const chunks: Buffer[] = []
    for await (const chunk of request) {
      chunks.push(Buffer.from(chunk))
    }
    let bytes = Buffer.concat(chunks)
    if (request.headers['content-encoding'] === 'gzip') {
      bytes = gunzipSync(bytes)
    }
    if (request.headers['content-encoding'] === 'zstd') {
      bytes = zstdDecompressSync(bytes)
    }
    const body = JSON.parse(bytes.toString())
    const provider = request.url?.split('/')[1]
    record.requests.push({
      provider,
      path: request.url,
      model: body.model,
      authorizationMatches: request.headers.authorization === `Bearer fixture-${provider}`,
      input: body.input
    })
    if (body.model === 'unsupported-model') {
      response.writeHead(404, { 'content-type': 'application/json' })
      response.end(
        JSON.stringify({
          error: {
            type: 'invalid_request_error',
            code: 'model_not_found',
            message: 'Synthetic model not found'
          }
        })
      )
      return
    }
    response.writeHead(200, { 'content-type': 'text/event-stream' })
    const event = (type: string, fields: Record<string, unknown>) =>
      response.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...fields })}\n\n`)
    const id = `response-${record.requests.length}`
    const output = {
      id: `message-${record.requests.length}`,
      type: 'message',
      status: 'completed',
      role: 'assistant',
      content: [
        { type: 'output_text', text: `Local reply ${record.requests.length}`, annotations: [] }
      ]
    }
    event('response.created', {
      response: { id, object: 'response', status: 'in_progress', output: [] }
    })
    if (body.model === 'timeout-model') {
      return
    }
    event('response.output_item.added', {
      output_index: 0,
      item: { ...output, status: 'in_progress', content: [] }
    })
    event('response.content_part.added', {
      item_id: output.id,
      output_index: 0,
      content_index: 0,
      part: { type: 'output_text', text: '', annotations: [] }
    })
    event('response.output_text.delta', {
      item_id: output.id,
      output_index: 0,
      content_index: 0,
      delta: output.content[0].text
    })
    event('response.output_text.done', {
      item_id: output.id,
      output_index: 0,
      content_index: 0,
      text: output.content[0].text
    })
    event('response.output_item.done', { output_index: 0, item: output })
    event('response.completed', {
      response: {
        id,
        object: 'response',
        status: 'completed',
        output: [output],
        usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 }
      }
    })
    response.end()
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address() as { port: number }
  writeFileSync(
    join(temporary, 'config.toml'),
    `model="unlisted-model-a"\nmodel_provider="a"\n${['a', 'b'].map((id) => `[model_providers.${id}]\nname="${id}"\nbase_url="http://127.0.0.1:${address.port}/${id}/v1"\nwire_api="responses"\nenv_key="FIXTURE_${id.toUpperCase()}"\nrequest_max_retries=0\nstream_max_retries=0\nstream_idle_timeout_ms=1000\n`).join('')}`
  )
  const child = spawn('/opt/homebrew/bin/codex', ['app-server'], {
    cwd: temporary,
    env: {
      HOME: temporary,
      CODEX_HOME: temporary,
      PATH: '/opt/homebrew/bin:/usr/bin:/bin',
      FIXTURE_A: 'fixture-a',
      FIXTURE_B: 'fixture-b',
      RUST_LOG: 'off'
    },
    stdio: ['pipe', 'pipe', 'pipe']
  })
  const pending = new Map<
    number,
    {
      method: string
      resolve: (value: Reply) => void
      reject: (error: Error) => void
      timer: NodeJS.Timeout
    }
  >()
  const events: { method: string; params?: Reply }[] = []
  let counter = 0
  let stderr = ''
  child.stderr.on('data', (chunk) => {
    stderr += chunk
  })
  createInterface({ input: child.stdout }).on('line', (line) => {
    const frame = JSON.parse(line)
    const waiting = pending.get(frame.id)
    if (waiting) {
      clearTimeout(waiting.timer)
      pending.delete(frame.id)
      if (frame.error) {
        waiting.reject(
          new CodexAppServerRequestError(waiting.method, frame.error.code, frame.error.message)
        )
      } else {
        waiting.resolve(frame.result)
      }
    } else {
      events.push(frame)
    }
  })
  const connection = {
    request(method: string, params?: Record<string, unknown>): Promise<Reply> {
      return new Promise((resolve, reject) => {
        const id = ++counter
        const timer = setTimeout(() => {
          pending.delete(id)
          reject(new Error(`RPC timeout: ${method}`))
        }, 15000)
        pending.set(id, { method, resolve, reject, timer })
        child.stdin.write(`${JSON.stringify({ id, method, params })}\n`)
      })
    }
  }
  const turn = async (threadId: string, model: string) => {
    const result = await connection.request('turn/start', {
      threadId,
      model,
      input: [{ type: 'text', text: `Synthetic input ${model}`, text_elements: [] }]
    })
    assert.ok(result.turn?.id)
    const until = Date.now() + 20000
    while (Date.now() < until) {
      const done = events.find(
        (frame) => frame.method === 'turn/completed' && frame.params?.turn?.id === result.turn!.id
      )
      if (done) {
        return done.params.turn
      }
      await new Promise((resolve) => setTimeout(resolve, 20))
    }
    throw new Error(`Turn deadline: ${model}; events=${JSON.stringify(events.slice(-5))}`)
  }
  try {
    record.version = await new Promise((resolve) => {
      const probe = spawn('/opt/homebrew/bin/codex', ['--version'], {
        env: { HOME: temporary, PATH: '/opt/homebrew/bin:/usr/bin:/bin' }
      })
      let text = ''
      probe.stdout.on('data', (data) => {
        text += data
      })
      probe.on('close', () => resolve(text.trim()))
    })
    await connection.request('initialize', {
      clientInfo: { name: 'dravion-local-routing', version: '1' },
      capabilities: { experimentalApi: true }
    })
    let previous: string | null = null
    for (const [provider, model] of [
      ['a', 'unlisted-model-a'],
      ['b', 'claude-custom-model'],
      ['a', 'vendor/return-model']
    ]) {
      const opened = await openCodexThread(
        connection,
        { cwd: temporary, resumeThreadId: previous, modelProvider: provider, model },
        15000
      )
      if (previous) {
        assert.equal(opened.forkedFromThreadId, previous)
      }
      assert.equal((await turn(opened.threadId, model)).status, 'completed')
      const actual = record.requests.at(-1)
      assert.equal(actual.provider, provider)
      assert.equal(actual.model, model)
      assert.equal(actual.authorizationMatches, true)
      if (previous) {
        assert.ok(JSON.stringify(actual.input).includes('Local reply 1'))
      }
      await connection.request('thread/unsubscribe', { threadId: opened.threadId })
      previous = opened.threadId
      record.checks.push(`Production continuation used ${provider}/${model} with preserved context`)
    }
    for (const model of ['unsupported-model', 'timeout-model']) {
      const opened = await openCodexThread(
        connection,
        { cwd: temporary, resumeThreadId: previous, modelProvider: 'a', model },
        15000
      )
      const outcome = await turn(opened.threadId, model)
      assert.equal(outcome.status, 'failed')
      assert.ok(outcome.error)
      record.checks.push({ model, status: outcome.status, error: outcome.error })
      await connection.request('thread/unsubscribe', { threadId: opened.threadId })
      previous = opened.threadId
    }
    assert.equal(record.requests.length, 5)
    record.passed = true
  } catch (error) {
    record.failure = error instanceof Error ? error.stack : String(error)
    record.diagnostics = stderr.slice(-4000)
    process.exitCode = 1
  } finally {
    for (const entry of pending.values()) {
      clearTimeout(entry.timer)
    }
    child.kill('SIGTERM')
    await new Promise<void>((resolve) => {
      if (child.exitCode !== null || child.signalCode !== null) {
        resolve()
      } else {
        child.once('exit', () => resolve())
      }
    })
    server.closeAllConnections()
    await new Promise<void>((resolve) => server.close(() => resolve()))
    rmSync(temporary, { recursive: true, force: true })
    record.cleanedUp = true
    writeFileSync(
      join(evidence, 'native-routing-result.json'),
      `${JSON.stringify(record, null, 2)}\n`
    )
    console.log(
      JSON.stringify({
        passed: record.passed,
        checks: record.checks,
        failure: record.failure,
        requests: record.requests.length,
        cleanedUp: record.cleanedUp
      })
    )
  }
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
