import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { discoverUnitFiles } from '../../../../config/scripts/ci/unit-selection/dependency-graph/ci-unit-files.mjs'

const root = process.cwd()
const destination = path.resolve(process.argv[2] ?? '.dravion/full-acceptance/recheck')
mkdirSync(destination, { recursive: true })
const slotFile = 'config/scripts/preflight/changed-checks/check-changed-slot.test.mjs'
const files = discoverUnitFiles(root)
if (!files.includes(slotFile)) throw new Error('Recheck the queue-test split against this checkout')
const mainManifest = path.join(destination, 'main-files.json')
const slotManifest = path.join(destination, 'slot-file.json')
writeFileSync(
  mainManifest,
  JSON.stringify(
    files.filter((file) => file !== slotFile),
    null,
    2
  )
)
writeFileSync(slotManifest, JSON.stringify([slotFile]))
const checks = [
  ['main', mainManifest],
  ['slot-fast', slotManifest, '^(?!.*says Position)(?!.*prints the corrected line).*$'],
  ['slot-99', slotManifest, 'says Position 100 of 100'],
  ['slot-100', slotManifest, 'says Position 101 of over 100'],
  ['slot-101', slotManifest, 'says Position over 100'],
  ['slot-corrected', slotManifest, 'prints the corrected line']
]
const results = []
for (const [name, manifest, pattern] of checks) {
  const args = [
    'config/scripts/preflight/migration/verify-dravion-migration.mjs',
    '--unit-only',
    '--keep-going',
    `--tests-file=${manifest}`,
    `--evidence-dir=${path.join(destination, name)}`,
    ...(pattern ? [`--test-name-pattern=${pattern}`] : [])
  ]
  // The existing verifier enforces 60 seconds for each actual test subprocess.
  const child = spawn(process.execPath, args, { cwd: root, stdio: 'inherit' })
  const code = await new Promise((resolve, reject) => {
    child.once('error', reject)
    child.once('exit', (code) => resolve(code))
  })
  results.push({ name, args, exitCode: code })
  writeFileSync(path.join(destination, 'runs.json'), JSON.stringify(results, null, 2))
}
process.exitCode = results.some((result) => result.exitCode !== 0) ? 1 : 0
