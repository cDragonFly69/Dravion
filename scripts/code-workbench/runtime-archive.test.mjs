import assert from 'node:assert/strict'
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { downloadRuntimeArchive } from './download-runtime-archive.mjs'
import manifest from './runtime-manifest.cjs'

test(
  'packaging refuses missing dependencies, changed payloads and replaced links',
  { timeout: 5_000 },
  async () => {
    const temporary = await mkdtemp(join(tmpdir(), 'dravion-runtime-package-'))
    const source = join(temporary, 'source')
    const packaged = join(temporary, 'packaged')
    const dependency = 'node_modules/runtime-dependency/index.js'
    try {
      await mkdir(join(source, 'node_modules/runtime-dependency'), { recursive: true })
      await writeFile(join(source, dependency), 'module.exports = 42\n')
      await symlink('node_modules/runtime-dependency/index.js', join(source, 'entry.js'))
      await cp(source, packaged, { recursive: true, verbatimSymlinks: true })
      assert.equal(manifest.assertPackagedRuntimeMatchesSource(packaged, source), 2)
      await writeFile(join(packaged, dependency), 'module.exports = 0\n')
      assert.throws(
        () => manifest.assertPackagedRuntimeMatchesSource(packaged, source),
        /differs or is missing/
      )
      await rm(join(packaged, 'node_modules'), { recursive: true })
      assert.throws(
        () => manifest.assertPackagedRuntimeMatchesSource(packaged, source),
        /differs or is missing/
      )
      await cp(source, packaged, { recursive: true, verbatimSymlinks: true })
      await rm(join(packaged, 'entry.js'))
      await writeFile(join(packaged, 'entry.js'), 'replacement\n')
      assert.throws(
        () => manifest.assertPackagedRuntimeMatchesSource(packaged, source),
        /differs or is missing/
      )
    } finally {
      await rm(temporary, { recursive: true, force: true })
    }
  }
)

test(
  'archive download accepts only the pinned digest and exact byte range',
  { timeout: 60_000 },
  async () => {
    const content = Buffer.from('code-server archive fixture\n')
    const directory = await mkdtemp(join(tmpdir(), 'dravion-runtime-download-'))
    let responseMode = 'valid'
    let requestCount = 0
    const server = createServer((request, response) => {
      requestCount++
      assert.equal(request.headers.range, 'bytes=0-27')
      response.writeHead(responseMode === 'full-response' ? 200 : 206, {
        'Content-Range': 'bytes 0-27/28'
      })
      response.end(responseMode === 'corrupt' ? Buffer.alloc(content.length, 'x') : content)
    })
    try {
      await new Promise((resolve, reject) => {
        server.once('error', reject)
        server.listen(0, '127.0.0.1', resolve)
      })
      const asset = {
        url: `http://127.0.0.1:${server.address().port}/runtime.tar.gz`,
        size: 28,
        sha256: '94901dda8f70bfc3eca7bd14e53b407397309f6051e0a85f04d9402d5c881bce'
      }
      const destination = join(directory, 'valid.tar.gz')
      await downloadRuntimeArchive(asset, destination, 1)
      assert.deepEqual(await readFile(destination), content)
      await downloadRuntimeArchive(asset, destination, 1)
      assert.equal(requestCount, 1)

      responseMode = 'corrupt'
      await assert.rejects(
        downloadRuntimeArchive(asset, join(directory, 'corrupt.tar.gz'), 1),
        /SHA256 mismatch/
      )
      responseMode = 'full-response'
      await assert.rejects(
        downloadRuntimeArchive(asset, join(directory, 'full.tar.gz'), 1),
        /Invalid archive range/
      )
    } finally {
      if (server.listening) {
        server.closeAllConnections()
        await new Promise((resolve, reject) =>
          server.close((error) => (error ? reject(error) : resolve()))
        )
      }
      await rm(directory, { recursive: true, force: true })
    }
  }
)
