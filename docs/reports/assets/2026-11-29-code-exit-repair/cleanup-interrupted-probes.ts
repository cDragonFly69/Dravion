import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes'

async function main() {
  const evidence = path.resolve('docs/reports/assets/2026-11-29-code-exit-repair')
  const record: unknown[] = []
  for (const name of ['KahGsl', 'z1ySca']) {
    const temporary = `/private/tmp/dravion-code-theme-${name}`
    if (!existsSync(temporary)) continue
    const source = path.join(
      temporary,
      'application/resources/code-workbench-extension/extension.cjs'
    )
    const injectedByThisTask = readFileSync(source, 'utf8').includes(
      `${temporary}/allow-bridge-activation`
    )
    const initialProbe = statSync(path.join(evidence, 'baseline/initial.png')).mtimeMs
    const fixtureStarted = statSync(temporary).birthtimeMs
    if (
      !injectedByThisTask &&
      !(fixtureStarted <= initialProbe && initialProbe - fixtureStarted < 60_000)
    ) {
      throw new Error(`Refusing to clean a fixture not attributable to this task: ${temporary}`)
    }
    const tracker = createOwnedProcessTracker(temporary)
    const cleanup = await tracker.cleanup(path.join(temporary, 'profile'))
    rmSync(temporary, { recursive: true, force: true })
    record.push({ temporary, injectedByThisTask, cleanup, removed: !existsSync(temporary) })
  }
  writeFileSync(path.join(evidence, 'interrupted-cleanup.json'), JSON.stringify(record, null, 2))
  console.log(JSON.stringify({ cleaned: record.length }))
}
const keepAlive = setInterval(() => {}, 1000)
main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
