import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { setImmediate as nextTurn, setTimeout as wait } from 'node:timers/promises'
import { parseArgs } from 'node:util'
import { build } from 'esbuild'

const { values } = parseArgs({
  options: {
    'source-root': { type: 'string' },
    'runtime-output': { type: 'string' },
    output: { type: 'string' }
  }
})
const root = resolve(import.meta.dirname, '../../../..')
const sourceRoot = values['source-root'] ? resolve(values['source-root']) : root
const output = values.output
  ? resolve(values.output)
  : resolve(import.meta.dirname, 'delivery-after.json')
const sendDirectory = 'src/renderer/src/components/native-chat/session/terminal/send'
const sources = new Map()
const transportSource = `
  const transports = new Map();
  export function setTransport(id, transport) { transports.set(id, transport) }
  export function removeTransport(id) { transports.delete(id) }
  export function sendRuntimePtyInputVerified(id, data, purpose, options) {
    const transport = transports.get(id);
    if (!transport) throw new Error('No controlled transport for ' + id);
    return transport(data, purpose, options);
  }
  export function sendRuntimePtyInput() {
    throw new Error('Unexpected unobserved terminal write');
  }
`
const bundled = await build({
  stdin: {
    contents: `
      export { buildAskAnswerKeys, buildCodexAskAnswerKeys } from './src/shared/native-chat/input/questions/native-chat-ask-answer.ts';
      export { sendNativeChatAskAnswer } from './${sendDirectory}/native-chat-runtime-send.ts';
      export { sendNativeChatObservedWrites } from './${sendDirectory}/native-chat-observed-send.ts';
      export { setTransport, removeTransport } from 'delivery-probe-transport';
    `,
    resolveDir: root,
    sourcefile: 'delivery-probe-entry.ts'
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  target: 'node24',
  logLevel: 'silent',
  plugins: [
    {
      name: 'controlled-transport-and-source-snapshot',
      setup(plugin) {
        plugin.onResolve(
          {
            filter:
              /^(delivery-probe-transport|@\/runtime\/hosted-terminals\/input\/runtime-terminal-(verified-input|input-send))$/
          },
          () => ({ path: 'transport', namespace: 'delivery-probe' })
        )
        plugin.onLoad({ filter: /.*/, namespace: 'delivery-probe' }, () => ({
          contents: transportSource,
          loader: 'js'
        }))
        plugin.onLoad({ filter: /\.(ts|tsx)$/ }, ({ path }) => {
          const name = relative(root, path)
          if (!name.startsWith('src/')) {
            return
          }
          const snapshot = resolve(sourceRoot, name)
          const selected = existsSync(snapshot) ? snapshot : path
          const contents = readFileSync(selected, 'utf8')
          sources.set(name, {
            path: name,
            source: selected === path ? 'workspace' : 'snapshot',
            sha256: createHash('sha256').update(contents).digest('hex')
          })
          return { contents, loader: path.endsWith('.tsx') ? 'tsx' : 'ts' }
        })
      }
    }
  ]
})
const api = await import(
  `data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`
)
if (values['runtime-output']) {
  const runtimeOutput = resolve(values['runtime-output'])
  mkdirSync(dirname(runtimeOutput), { recursive: true })
  writeFileSync(runtimeOutput, bundled.outputFiles[0].text)
  writeFileSync(`${runtimeOutput}.json`, `${JSON.stringify([...sources.values()], null, 2)}\n`)
  console.log(JSON.stringify({ runtimeOutput, sources: sources.size }))
  process.exit(0)
}
const round = (value) => Math.round(value * 100) / 100
const options = ['A', 'B', 'C', 'D'].map((label) => ({ label }))
const prompt = (properties = {}) => ({
  questions: [{ question: 'Choose an answer', multiSelect: false, options, ...properties }]
})
const cases = [
  {
    name: 'claude-single',
    groups: api.buildAskAnswerKeys(prompt(), [{ indices: [1] }]),
    bytes: ['2']
  },
  {
    name: 'claude-free-text',
    groups: api.buildAskAnswerKeys(prompt(), [{ indices: [], other: 'custom answer' }]),
    bytes: ['5', 'custom answer', '\r']
  },
  {
    name: 'claude-multi-three',
    groups: api.buildAskAnswerKeys(prompt({ multiSelect: true }), [{ indices: [0, 1, 2] }]),
    bytes: ['1', '2', '3', '\x1b[C', '\r']
  },
  {
    name: 'codex-third-with-note',
    groups: api.buildCodexAskAnswerKeys(prompt(), [{ indices: [2], other: 'note' }]),
    bytes: ['\x1b[B', '\x1b[B', '\t', 'note', '\r']
  }
]
let nextId = 0
const receipt = {
  recordedAt: new Date().toISOString(),
  sourceRoot,
  node: process.version,
  scope:
    'Real answer builders, sender, observed writer and PTY queue; only transport acknowledgment is controlled. No PTY, TUI, browser or account is opened.',
  limitations: [
    'Transport acknowledgment does not prove that a TUI has rendered or accepted a selector transition.',
    'Timings include real timers and event-loop scheduling in this process, without renderer throttling or network I/O.'
  ],
  benchmarks: [],
  checks: [],
  sources: [...sources.values()].sort((a, b) => a.path.localeCompare(b.path)),
  passed: false
}

async function bounded(promise, label) {
  let timer
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Timed out: ${label}`)), 15_000)
      })
    ])
  } finally {
    clearTimeout(timer)
  }
}

function controlledTransport(name, autoAckMs) {
  const id = `${name}-${++nextId}`
  const startedAt = performance.now()
  const writes = []
  const waiters = new Map()
  const timers = []
  api.setTransport(id, (data, purpose, writeOptions) => {
    let resolveAck
    let rejectAck
    const acknowledgment = new Promise((resolveAckPromise, rejectAckPromise) => {
      resolveAck = resolveAckPromise
      rejectAck = rejectAckPromise
    })
    const row = {
      data,
      hex: Buffer.from(data).toString('hex'),
      atMs: round(performance.now() - startedAt),
      purpose,
      requireWriteSettlement: writeOptions?.requireWriteSettlement === true
    }
    const acknowledge = (kind) => {
      if (row.ack !== undefined) {
        return
      }
      row.ack = kind
      row.ackAtMs = round(performance.now() - startedAt)
      if (kind === 'unknown') {
        rejectAck(new Error('Controlled lost acknowledgment'))
      } else {
        resolveAck(kind === 'accepted')
      }
    }
    writes.push({ row, acknowledge })
    waiters.get(writes.length - 1)?.(writes.at(-1))
    if (autoAckMs === 0) {
      acknowledge('accepted')
    } else if (autoAckMs !== undefined) {
      timers.push(setTimeout(() => acknowledge('accepted'), autoAckMs))
    }
    return acknowledgment
  })
  return {
    id,
    writes,
    elapsed: () => round(performance.now() - startedAt),
    snapshot: () => writes.map(({ row }) => ({ ...row })),
    at: (index) =>
      writes[index] ??
      bounded(
        new Promise((resolveWrite) => waiters.set(index, resolveWrite)),
        `${name} write ${index}`
      ),
    close() {
      for (const timer of timers) {
        clearTimeout(timer)
      }
      for (const entry of writes) {
        entry.acknowledge('accepted')
      }
      api.removeTransport(id)
    }
  }
}

async function benchmark(example, ackMs = 0) {
  const transport = controlledTransport(example.name, ackMs)
  const delivery = []
  const handle = api.sendNativeChatAskAnswer(transport.id, example.groups, (accepted) =>
    delivery.push({ accepted, atMs: transport.elapsed() })
  )
  try {
    await bounded(handle.settled, example.name)
    const outcome = await handle.outcome
    const bytes = transport.writes.map(({ row }) => row.data)
    assert.deepEqual(bytes, example.bytes)
    assert.equal(outcome, 'submitted')
    assert.deepEqual(
      delivery.map(({ accepted }) => accepted),
      [true]
    )
    assert.ok(transport.writes.every(({ row }) => row.requireWriteSettlement))
    receipt.benchmarks.push({
      name: example.name,
      ackMs,
      estimateMs: handle.settleAfterMs,
      settledMs: transport.elapsed(),
      outcome,
      groups: example.groups,
      writes: transport.snapshot(),
      delivery
    })
  } finally {
    handle.cancel(true)
    transport.close()
  }
}

async function check(name, run) {
  const result = { name, passed: false }
  receipt.checks.push(result)
  try {
    await run(result)
    result.passed = true
  } catch (error) {
    result.error = error.message
  }
}

async function heldAcknowledgment(result, zeroEstimate) {
  const example = cases[0]
  const transport = controlledTransport(result.name)
  const delivery = []
  const handle = zeroEstimate
    ? api.sendNativeChatObservedWrites(transport.id, [{ data: '2', delayBeforeMs: 0 }], {
        clearInput: '',
        stopOnUnconfirmed: true,
        onDeliverySettled: (accepted) => delivery.push(accepted)
      })
    : api.sendNativeChatAskAnswer(transport.id, example.groups, (accepted) =>
        delivery.push(accepted)
      )
  let settled = false
  handle.settled.then(() => {
    settled = true
  })
  try {
    const first = await transport.at(0)
    await nextTurn()
    result.beforeAck = { settled, finished: handle.finished(), delivery: [...delivery] }
    first.acknowledge('accepted')
    await bounded(handle.settled, result.name)
    await nextTurn()
    result.outcome = await handle.outcome
    result.writes = transport.snapshot()
    result.delivery = delivery
    assert.deepEqual(result.beforeAck, { settled: false, finished: false, delivery: [] })
    assert.equal(result.outcome, 'submitted')
    assert.deepEqual(delivery, [true])
  } finally {
    handle.cancel(true)
    transport.close()
  }
}

async function stoppedSequence(result, outcome, index) {
  const example = cases[2]
  const transport = controlledTransport(result.name)
  const delivery = []
  const handle = api.sendNativeChatAskAnswer(transport.id, example.groups, (accepted) =>
    delivery.push(accepted)
  )
  try {
    for (let position = 0; position <= index; position++) {
      const entry = await transport.at(position)
      entry.acknowledge(position === index ? outcome : 'accepted')
    }
    await bounded(handle.settled, result.name)
    await wait(handle.settleAfterMs + 25)
    result.outcome = await handle.outcome
    result.delivery = delivery
    result.writes = transport.snapshot()
    assert.deepEqual(
      result.writes.map(({ data }) => data),
      example.bytes.slice(0, index + 1)
    )
    assert.deepEqual(delivery, [false])
    assert.equal(
      result.outcome,
      outcome === 'rejected' && index === 0 ? 'not-submitted' : 'uncertain'
    )
  } finally {
    handle.cancel(true)
    transport.close()
  }
}

async function cancelledSequence(result, cancelWithAckPending) {
  const example = cases[2]
  const transport = controlledTransport(result.name)
  const delivery = []
  const handle = api.sendNativeChatAskAnswer(transport.id, example.groups, (accepted) =>
    delivery.push(accepted)
  )
  try {
    const first = await transport.at(0)
    if (!cancelWithAckPending) {
      first.acknowledge('accepted')
      await nextTurn()
    }
    handle.cancel(true)
    first.acknowledge('accepted')
    await bounded(handle.settled, result.name)
    await wait(handle.settleAfterMs + 25)
    result.outcome = await handle.outcome
    result.writes = transport.snapshot()
    result.delivery = delivery
    assert.deepEqual(
      result.writes.map(({ data }) => data),
      example.bytes.slice(0, 1)
    )
    assert.deepEqual(delivery, [])
    assert.equal(result.outcome, 'uncertain')
  } finally {
    handle.cancel(true)
    transport.close()
  }
}

try {
  for (const example of cases) {
    await benchmark(example)
  }
  await benchmark(cases[3], 50)
  await Promise.all([
    check('answer-remains-pending-before-ack', (result) => heldAcknowledgment(result, false)),
    check('zero-estimate-remains-pending-before-ack', (result) => heldAcknowledgment(result, true)),
    check('first-write-rejection-stops', (result) => stoppedSequence(result, 'rejected', 0)),
    check('later-write-rejection-stops', (result) => stoppedSequence(result, 'rejected', 1)),
    check('lost-ack-stops-with-uncertain-outcome', (result) =>
      stoppedSequence(result, 'unknown', 1)
    ),
    check('cancel-while-ack-pending-stops', (result) => cancelledSequence(result, true)),
    check('cancel-during-group-delay-stops', (result) => cancelledSequence(result, false))
  ])
  receipt.passed = receipt.checks.every(({ passed }) => passed)
} catch (error) {
  receipt.error = error.stack
} finally {
  mkdirSync(dirname(output), { recursive: true })
  writeFileSync(output, `${JSON.stringify(receipt, null, 2)}\n`)
}
console.log(
  JSON.stringify({
    output,
    passed: receipt.passed,
    benchmarks: receipt.benchmarks.map(({ name, ackMs, settledMs }) => ({
      name,
      ackMs,
      settledMs
    })),
    checks: receipt.checks.map(({ name, passed, error }) => ({ name, passed, error })),
    error: receipt.error
  })
)
if (!receipt.passed) {
  process.exitCode = 1
}
