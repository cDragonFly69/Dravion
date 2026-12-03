import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  writeFileSync
} from 'node:fs'
import { randomUUID } from 'node:crypto'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createInterface } from 'node:readline'

// Isolated protocol fixture: never calls a model or reads outside the synthetic profile.
const root = dirname(fileURLToPath(import.meta.url))
if (process.argv.includes('--version')) {
  console.log('codex-cli 0.158.0')
  process.exit(0)
}
const home = process.env.CODEX_HOME
if (!home || relative(root, home).startsWith('..')) {
  throw new Error('Fixture requires a synthetic account home')
}
const authPath = join(home, 'auth.json')
const auth = existsSync(authPath) ? JSON.parse(readFileSync(authPath, 'utf8')) : null
const claims = auth?.tokens?.id_token
  ? JSON.parse(Buffer.from(auth.tokens.id_token.split('.')[1], 'base64url').toString())
  : null
const account = claims
  ? {
      type: 'chatgpt',
      email: claims.email,
      planType: claims['https://api.openai.com/auth'].chatgpt_plan_type
    }
  : null
const threadId = randomUUID()
const turnId = randomUUID()
let threadModel
const send = (frame) => process.stdout.write(`${JSON.stringify(frame)}\n`)
const lines = createInterface({ input: process.stdin })
lines.on('line', (line) => {
  const message = JSON.parse(line)
  if (!message.method || message.id === undefined) return
  const reply = (result) => send({ id: message.id, result })
  switch (message.method) {
    case 'initialize':
      return reply({})
    case 'account/read':
      return reply({ account, requiresOpenaiAuth: true })
    case 'experimentalFeature/list':
      return reply({
        data: [{ name: 'image_generation', enabled: !existsSync(join(home, 'disable-image')) }],
        nextCursor: null
      })
    case 'config/read':
      return reply({ config: {} })
    case 'model/list':
      return reply({ data: [], nextCursor: null })
    case 'skills/list':
      return reply({ data: [] })
    case 'thread/start':
      threadModel = message.params.model
      return reply({ thread: { id: threadId } })
    case 'turn/start': {
      appendFileSync(
        join(root, 'image-cli-calls.jsonl'),
        JSON.stringify({
          account: account.email,
          plan: account.planType,
          home: relative(root, home),
          threadModel,
          turnModel: message.params.model,
          prompt: message.params.input[0].text
        }) + '\n'
      )
      reply({ turn: { id: turnId } })
      if (message.params.input[0].text === 'ROTATE' && account.planType === 'plus') {
        send({
          method: 'turn/completed',
          params: {
            threadId,
            turn: {
              id: turnId,
              status: 'failed',
              error: { message: 'Fixture quota exhausted', codexErrorInfo: 'usageLimitExceeded' }
            }
          }
        })
        return
      }
      const directory = join(home, 'generated_images', threadId)
      mkdirSync(directory, { recursive: true })
      const savedPath = join(directory, 'fixture.png')
      writeFileSync(savedPath, readFileSync(join(root, 'fixture.png')))
      appendFileSync(
        join(root, 'image-paths.jsonl'),
        JSON.stringify({
          home,
          realHome: realpathSync(home),
          directory,
          realDirectory: realpathSync(directory),
          savedPath,
          threadId
        }) + '\n'
      )
      send({
        method: 'item/completed',
        params: {
          threadId,
          turnId,
          item: { type: 'imageGeneration', status: 'completed', savedPath }
        }
      })
      send({
        method: 'turn/completed',
        params: { threadId, turn: { id: turnId, status: 'completed' } }
      })
      return
    }
    default:
      return send({
        id: message.id,
        error: { code: -32601, message: 'Fixture does not implement this method' }
      })
  }
})
process.stdin.on('end', () => process.exit(0))
setTimeout(() => process.exit(3), 120000).unref()
