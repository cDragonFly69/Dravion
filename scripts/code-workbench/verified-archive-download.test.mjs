import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { downloadVerifiedArchive } from '../../src/main/network/verified-archive-download.mjs'

const chunkBytes = 16_384
const payload = Buffer.alloc(chunkBytes * 2, 'a')
const asset = {
  url: 'https://fixture.invalid/archive.vsix',
  size: payload.length,
  sha256: createHash('sha256').update(payload).digest('hex')
}

function response(start, end, body = payload.subarray(start, end + 1)) {
  return new Response(body, {
    status: 206,
    headers: { 'content-range': `bytes ${start}-${end}/${payload.length}` }
  })
}

test('resumes completed ranges after a failure, and validates the final cached archive', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'verified-archive-'))
  const destination = join(directory, 'extension.vsix')
  const requested = []
  let failing = true
  const fetcher = async (_url, options) => {
    const [, first, last] = /bytes=(\d+)-(\d+)/.exec(options.headers.Range)
    const start = Number(first)
    const end = Number(last)
    requested.push(start)
    if (failing && start !== 0) {
      throw new Error('fixture interrupted download')
    }
    return response(start, end)
  }
  try {
    await assert.rejects(
      downloadVerifiedArchive(asset, destination, { fetcher, chunkBytes, concurrency: 1 }),
      /fixture interrupted/
    )
    failing = false
    await downloadVerifiedArchive(asset, destination, { fetcher, chunkBytes, concurrency: 1 })
    assert.deepEqual(requested, [0, chunkBytes, chunkBytes])
    assert.deepEqual(await readFile(destination), payload)
    await downloadVerifiedArchive(asset, destination, { fetcher, chunkBytes })
    assert.equal(requested.length, 3)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('rejects oversized ranges, incorrect metadata and invalid digests without publishing a file', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'verified-archive-'))
  const invalid = [
    [() => response(0, chunkBytes - 1, Buffer.alloc(chunkBytes + 1)), /exceeded/],
    [() => response(1, chunkBytes), /Invalid archive range/],
    [
      (_url, options) => {
        const [, first, last] = /bytes=(\d+)-(\d+)/.exec(options.headers.Range)
        return response(Number(first), Number(last), Buffer.alloc(chunkBytes, 'b'))
      },
      /SHA256 mismatch/
    ]
  ]
  try {
    for (const [index, [fetcher, expected]] of invalid.entries()) {
      const destination = join(directory, `${index}.vsix`)
      await assert.rejects(
        downloadVerifiedArchive(asset, destination, { fetcher, chunkBytes, concurrency: 1 }),
        expected
      )
      await assert.rejects(readFile(destination), { code: 'ENOENT' })
    }
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('cancels all in-flight ranges before finishing', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'verified-archive-'))
  const controller = new AbortController()
  const reason = new Error('fixture closed')
  let started = 0
  let cancelled = 0
  const fetcher = (_url, { signal }) =>
    new Promise((_resolve, reject) => {
      started++
      signal.addEventListener(
        'abort',
        () => {
          cancelled++
          reject(signal.reason)
        },
        { once: true }
      )
      if (started === 2) {
        controller.abort(reason)
      }
    })
  try {
    await assert.rejects(
      downloadVerifiedArchive(asset, join(directory, 'cancelled.vsix'), {
        fetcher,
        chunkBytes,
        concurrency: 2,
        signal: controller.signal
      }),
      reason
    )
    assert.equal(cancelled, 2)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
