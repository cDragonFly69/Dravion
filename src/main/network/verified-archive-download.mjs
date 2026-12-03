import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream } from 'node:fs'
import { mkdir, rename, rm, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'

const REQUEST_TIMEOUT_MS = 180_000

async function sha256File(file) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(file)) {
    hash.update(chunk)
  }
  return hash.digest('hex')
}

async function sizeIfPresent(file) {
  try {
    return (await stat(file)).size
  } catch (error) {
    if (error.code === 'ENOENT') {
      return undefined
    }
    throw error
  }
}

async function downloadRange(asset, file, start, end, signal, fetcher) {
  const size = end - start + 1
  if ((await sizeIfPresent(file)) === size) {
    return
  }
  const response = await fetcher(asset.url, {
    headers: { Range: `bytes=${start}-${end}` },
    credentials: 'omit',
    redirect: 'follow',
    signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)])
  })
  if (
    response.status !== 206 ||
    response.headers.get('content-range') !== `bytes ${start}-${end}/${asset.size}` ||
    !response.body
  ) {
    await response.body?.cancel()
    throw new Error(`Invalid archive range ${start}-${end}: HTTP ${response.status}`)
  }
  let received = 0
  const limit = new Transform({
    transform(chunk, _encoding, callback) {
      received += chunk.length
      callback(
        received > size ? new Error('Archive range exceeded its expected size') : null,
        chunk
      )
    }
  })
  const partial = `${file}.partial`
  await pipeline(Readable.fromWeb(response.body), limit, createWriteStream(partial), { signal })
  if (received !== size) {
    throw new Error(`Incomplete archive range ${start}-${end}`)
  }
  await rename(partial, file)
}

export async function downloadVerifiedArchive(asset, destination, options = {}) {
  const {
    concurrency = 8,
    chunkBytes = 4 * 1024 * 1024,
    signal = new AbortController().signal,
    fetcher = fetch,
    onProgress = () => {}
  } = options
  if (
    !Number.isInteger(concurrency) ||
    concurrency < 1 ||
    concurrency > 32 ||
    !Number.isSafeInteger(chunkBytes) ||
    chunkBytes < 16_384 ||
    !Number.isSafeInteger(asset.size) ||
    asset.size < 1 ||
    !/^[a-f0-9]{64}$/.test(asset.sha256)
  ) {
    throw new Error('Invalid verified archive download parameters')
  }
  signal.throwIfAborted()
  if (
    (await sizeIfPresent(destination)) === asset.size &&
    (await sha256File(destination)) === asset.sha256
  ) {
    onProgress(asset.size, asset.size)
    return destination
  }
  await mkdir(dirname(destination), { recursive: true })
  const partsDirectory = `${destination}.${chunkBytes}.parts`
  await mkdir(partsDirectory, { recursive: true })
  const count = Math.ceil(asset.size / chunkBytes)
  const controller = new AbortController()
  const combined = AbortSignal.any([signal, controller.signal])
  let next = 0
  let completed = 0
  const workers = Array.from({ length: Math.min(count, concurrency) }, async () => {
    while (next < count) {
      combined.throwIfAborted()
      const index = next++
      const start = index * chunkBytes
      const end = Math.min(start + chunkBytes, asset.size) - 1
      await downloadRange(asset, join(partsDirectory, String(index)), start, end, combined, fetcher)
      completed += end - start + 1
      onProgress(completed, asset.size)
    }
  })
  try {
    await Promise.all(workers)
  } catch (error) {
    controller.abort(error)
    await Promise.allSettled(workers)
    throw error
  }
  combined.throwIfAborted()
  const assembled = `${destination}.partial`
  await pipeline(
    Readable.from(
      (async function* () {
        for (let index = 0; index < count; index++) {
          yield* createReadStream(join(partsDirectory, String(index)))
        }
      })()
    ),
    createWriteStream(assembled),
    { signal: combined }
  )
  const actual = await sha256File(assembled)
  if (actual !== asset.sha256) {
    await rm(assembled, { force: true })
    await rm(partsDirectory, { recursive: true, force: true })
    throw new Error(`Archive SHA256 mismatch: expected ${asset.sha256}, received ${actual}`)
  }
  combined.throwIfAborted()
  await rename(assembled, destination)
  await rm(partsDirectory, { recursive: true, force: true })
  return destination
}
