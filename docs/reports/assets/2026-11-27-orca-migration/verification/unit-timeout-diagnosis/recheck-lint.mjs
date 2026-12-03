import { spawnSync } from 'node:child_process'
import { collectChangedFiles } from '/private/tmp/dravion-orca-check.Wppafb/config/scripts/preflight/changed-checks/check-changed-pass-cache.mjs'
import { buildTasks } from '/private/tmp/dravion-orca-check.Wppafb/config/scripts/preflight/changed-checks/check-changed.mjs'
import { resolvePinnedBunExecutable } from '/private/tmp/dravion-orca-check.Wppafb/config/scripts/tool-invocation/pinned-bun-executable.mjs'
import { runProcessSync } from '/private/tmp/dravion-orca-check.Wppafb/src/packages/process-host/dist/run-process.js'

const root = '/private/tmp/dravion-orca-check.Wppafb'
const files = collectChangedFiles(root, 'HEAD')
const tasks = buildTasks(
  root,
  { typecheckProjects: [], unitTests: { related: [], colocated: [] }, staticAnalysis: true, checks: [] },
  { files, mergeBase: 'HEAD', maxWorkers: '2', bun: () => resolvePinnedBunExecutable(root, runProcessSync), transitive: false }
)
for (const task of tasks.filter(({ name }) => name === 'format' || name === 'oxlint')) {
  console.log(`Rechecking ${task.name} for ${files.length} changed paths`)
  for (const { program, args } of task.steps) {
    const result = spawnSync(program, args, { cwd: root, env: process.env, stdio: 'inherit', timeout: 60_000 })
    if (result.error) throw result.error
    if (result.status !== 0) process.exit(result.status ?? 1)
  }
  console.log(`PASS ${task.name}`)
}
