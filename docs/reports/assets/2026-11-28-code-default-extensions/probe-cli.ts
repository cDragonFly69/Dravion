import { mkdtempSync, mkdirSync, writeFileSync, readdirSync, rmSync } from 'node:fs'
import path from 'node:path'
import { runProcess } from '@orca/process-host'
import { buildPluginWorkerEnv } from '../../../../src/main/plugins/workers/parent-process/plugin-worker-env'

const base = mkdtempSync('/private/tmp/dravion-code-extension-probe-')
const evidence = path.resolve(process.argv[2])
mkdirSync(evidence, { recursive: true })
const runtime = path.resolve('.dravion/code-server-runtime')
const home = path.join(base, 'home')
mkdirSync(home)
const config = path.join(base, 'config.yaml')
writeFileSync(config, '{}\n')
const args = [
  path.join(runtime, 'out/node/entry.js'),
  '--config',
  config,
  '--user-data-dir',
  path.join(base, 'data'),
  '--extensions-dir',
  path.join(base, 'extensions')
]
const results = []
async function main() {
  try {
    for (const command of [
      ['--install-extension', 'anthropic.claude-code@2.1.332'],
      ['--list-extensions', '--show-versions']
    ]) {
      const result = await runProcess({
        program: path.join(runtime, 'lib/node'),
        args: [...args, ...command],
        env: buildPluginWorkerEnv({ PATH: process.env.PATH, HOME: home, TMPDIR: base }),
        timeoutMs: 240_000,
        maxOutputBytes: 32768
      })
      results.push({ command, ...result })
      writeFileSync(
        path.join(evidence, 'result.json'),
        JSON.stringify({ results, entries: readdirSync(path.join(base, 'extensions')) }, null, 2)
      )
      console.log(JSON.stringify({ command, ...result }))
    }
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
}
const keepAlive = setInterval(() => {}, 1000)
main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
