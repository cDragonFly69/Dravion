import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'

const root = process.cwd()
const evidence = import.meta.dirname
const temporary = await mkdtemp(path.join(root, '.dravion/first-message-latency/timeout-probe-'))
const require = createRequire(import.meta.url)
const record = { passed: false, cases: [], realModelRequests: 0 }
const keepAlive = setInterval(() => {}, 1000)
try {
  const module = path.join(temporary, 'transport.cjs')
  await build({
    stdin: {
      contents: `export { openCodexAppServerConnection } from './src/main/codex/app-server/codex-app-server-connection';
export { codexConfiguredThreadProvider } from './src/main/codex/structured/threads/codex-configured-thread-provider';
export { setAppEnvironment } from './src/shared/app-lifecycle/app-environment';`,
      resolveDir: root,
      loader: 'ts'
    },
    outfile: module, bundle: true, platform: 'node', format: 'cjs', target: 'node24', packages: 'external'
  })
  const { openCodexAppServerConnection, codexConfiguredThreadProvider, setAppEnvironment } = require(module)
  setAppEnvironment({
    getPath: () => temporary, getAppPath: () => root, getVersion: () => 'isolated-timeout-probe',
    isPackaged: () => false, onWillQuit() {}, exit: process.exit, getAppMetrics: () => []
  })
  const child = path.join(temporary, 'unresponsive-config.cjs')
  await writeFile(child, `const {createInterface}=require('node:readline');
const {appendFileSync}=require('node:fs');
createInterface({input:process.stdin}).on('line',line=>{
  const request=JSON.parse(line);
  appendFileSync(process.argv[2], JSON.stringify({method:request.method})+'\\n');
  if(request.method==='initialize') process.stdout.write(JSON.stringify({id:request.id,result:{userAgent:'isolated-probe'}})+'\\n');
});
process.stdin.on('end',()=>process.exit(0));
`)
  for (const budget of [null, 100]) {
    const requests = path.join(temporary, `requests-${budget}.jsonl`)
    const connection = await openCodexAppServerConnection({ command: process.execPath, args: [child, requests], cwd: temporary })
    const item = { configuredTimeoutMs: budget, processClosed: false }
    try {
      const started = performance.now()
      await assert.rejects(codexConfiguredThreadProvider(connection, temporary, 'dravion_openai_https', budget), (error) => {
        item.elapsedMs = Math.round(performance.now() - started)
        item.error = error.message
        return error.message === `codex app-server config/read exceeded ${budget ?? 3000}ms`
      })
      item.methods = (await readFile(requests, 'utf8')).trim().split('\n').map((line) => JSON.parse(line).method)
      assert.deepEqual(item.methods, ['initialize', 'initialized', 'config/read'])
    } finally {
      item.processClosed = await connection.close()
      record.cases.push(item)
      assert.equal(item.processClosed, true)
    }
  }
  record.passed = true
} finally {
  await rm(temporary, { recursive: true, force: true })
  record.temporaryRemoved = true
  await writeFile(path.join(evidence, 'config-timeout-probe.json'), JSON.stringify(record, null, 2) + '\n')
  clearInterval(keepAlive)
}
console.log(JSON.stringify(record))
