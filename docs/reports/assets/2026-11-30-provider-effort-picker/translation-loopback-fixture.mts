import assert from 'node:assert/strict'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { DatabaseSync } from 'node:sqlite'

export const codexName = 'Fixture Translation Codex API'
export const claudeName = 'Fixture Translation Claude API'
export const manualName = 'Fixture Manual Translation'
export const codexModels = ['gpt-fixture-translation-default', 'gpt-fixture-translation-selected']
export const claudeModel = 'claude-fixture-translation'
export const manualModel = 'fixture-manual-translation'
export const key = 'synthetic-translation-evidence-only'
export const translated = 'Synthetic translated reply.'
export const viewport = { width: 1280, height: 900 }

export function seedDatabase(databasePath: string, base: string): void {
  const database = new DatabaseSync(databasePath)
  try {
    database.exec('DELETE FROM providers WHERE category IS NULL')
    const insert = database.prepare('INSERT INTO providers VALUES (?,?,?,?,?,?,?,?)')
    insert.run(
      'fixture-translation',
      'codex',
      codexName,
      1,
      1,
      2,
      JSON.stringify({
        auth: { OPENAI_API_KEY: key },
        config: `model="${codexModels[0]}"\nmodel_provider="fixture"\n[model_providers.fixture]\nbase_url="${base}/codex/v1"\nwire_api="responses"`,
        modelCatalog: { models: codexModels.map((id) => ({ id })) }
      }),
      null
    )
    insert.run(
      'fixture-translation',
      'claude',
      claudeName,
      1,
      1,
      2,
      JSON.stringify({
        env: { ANTHROPIC_BASE_URL: `${base}/claude/v1`, ANTHROPIC_AUTH_TOKEN: key },
        modelCatalog: { models: [{ id: claudeModel }] }
      }),
      null
    )
  } finally {
    database.close()
  }
}

const responses = {
  '/codex/v1/responses': [
    { type: 'response.output_text.delta', delta: translated },
    {
      type: 'response.completed',
      response: {
        status: 'completed',
        output: [
          {
            type: 'message',
            content: [{ type: 'output_text', text: translated }]
          }
        ]
      }
    }
  ],
  '/claude/v1/messages': [
    { type: 'message_start', message: { role: 'assistant', content: [] } },
    { type: 'content_block_start', index: 0, content_block: { type: 'text', text: translated } },
    { type: 'content_block_stop', index: 0 },
    { type: 'message_delta', delta: { stop_reason: 'end_turn' } },
    { type: 'message_stop' }
  ],
  '/manual/v1/chat/completions': [
    { choices: [{ index: 0, delta: { content: translated }, finish_reason: 'stop' }] },
    '[DONE]'
  ]
}

type ObservedRequest = {
  endpoint: string
  model: string
  stream: boolean
  credentialMatches: boolean
}
export const requests: ObservedRequest[] = []
export async function respond(request: IncomingMessage, response: ServerResponse): Promise<void> {
  const endpoint = request.url ?? ''
  if (
    request.method === 'GET' &&
    (endpoint === '/codex/v1/models' || endpoint === '/claude/v1/models')
  ) {
    const models = endpoint.startsWith('/codex/') ? codexModels : [claudeModel]
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(
      JSON.stringify({
        data: models.map((id) => ({ id }))
      })
    )
    return
  }
  const events = Object.entries(responses).find(([route]) => route === endpoint)?.[1]
  if (request.method !== 'POST' || !events) {
    response.writeHead(404).end()
    return
  }
  let body = ''
  for await (const chunk of request) {
    body += chunk
  }
  const input = JSON.parse(body)
  assert.equal(typeof input.model, 'string')
  requests.push({
    endpoint,
    model: input.model,
    stream: input.stream === true,
    credentialMatches:
      request.headers.authorization === `Bearer ${key}` || request.headers['x-api-key'] === key
  })
  response
    .writeHead(200, { 'Content-Type': 'text/event-stream' })
    .end(
      events
        .map((event) => `data: ${typeof event === 'string' ? event : JSON.stringify(event)}\n\n`)
        .join('')
    )
}
