import Anthropic from '@anthropic-ai/sdk'

const started = performance.now()
const record = { sdk: '@anthropic-ai/sdk', model: 'gemini-2.5-pro', answered: false }
const client = new Anthropic({
  baseURL: process.env.PROBE_ANY_BASE,
  authToken: process.env.PROBE_ANY_TOKEN,
  apiKey: null,
  maxRetries: 0,
  timeout: 15_000,
  fetch: (url, init) => {
    record.endpoint = String(url)
    return fetch(url, init)
  }
})
try {
  const response = await client.messages.create({
    model: record.model,
    max_tokens: 256,
    messages: [{ role: 'user', content: 'Reply with exactly GEMINI_OK.' }]
  })
  record.response = response
  record.answered = response.content.some((block) => block.type === 'text' && block.text.includes('GEMINI_OK'))
} catch (error) {
  record.errorChain = []
  for (let current = error; current && record.errorChain.length < 5; current = current.cause) {
    record.errorChain.push({ name: current.name, message: current.message, code: current.code, status: current.status })
  }
}
record.elapsedMs = Math.round(performance.now() - started)
console.log(JSON.stringify(record))
