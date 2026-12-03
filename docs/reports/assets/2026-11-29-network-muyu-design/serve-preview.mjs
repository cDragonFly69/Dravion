import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const base = new URL('./', import.meta.url)
const root = new URL('../../../../', base)
const files = new Map([
  ['/', [new URL('network-prototype.html', base), 'text/html; charset=utf-8']],
  ['/network-prototype.css', [new URL('network-prototype.css', base), 'text/css; charset=utf-8']],
  ['/network-prototype.js', [new URL('network-prototype.js', base), 'text/javascript; charset=utf-8']],
  ['/src/renderer/src/assets/fonts/Geist-Variable.woff2', [new URL('src/renderer/src/assets/fonts/Geist-Variable.woff2', root), 'font/woff2']],
  ['/assets/brand/tavro-mark.svg', [new URL('assets/brand/tavro-mark.svg', root), 'image/svg+xml']]
])
const server = createServer(async (request, response) => {
  const file = files.get(new URL(request.url, 'http://127.0.0.1').pathname)
  if (!file || request.method !== 'GET') {
    response.writeHead(404).end()
    return
  }
  try {
    const bytes = await readFile(fileURLToPath(file[0]))
    response.writeHead(200, { 'Content-Type': file[1], 'Cache-Control': 'no-store' }).end(bytes)
  } catch (error) {
    console.error(error.message)
    response.writeHead(500).end('Preview asset could not be read.')
  }
})
server.listen(Number(process.argv[2] ?? 0), '127.0.0.1', () => {
  console.log(JSON.stringify({ url: `http://127.0.0.1:${server.address().port}/`, pid: process.pid }))
})
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close())
