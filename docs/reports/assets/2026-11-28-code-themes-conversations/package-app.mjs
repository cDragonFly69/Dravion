import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { getLocalBuildIdentity } from '../../../../config/scripts/desktop-distribution/macos/build-mac-local.mjs'

// Reuse the model-picker packaging runner with a fresh output and the current verified build.
const root = process.cwd()
const evidence = import.meta.dirname
const output = path.resolve(process.argv[2] ?? 'dist/Dravion-20261128-code-themes')
assert.equal(existsSync(output), false, `Refusing to overwrite a build: ${output}`)
const recordName = process.argv[3] ?? 'app-package.json'
assert.match(recordName, /^app-package(?:-[a-z0-9]+)*\.json$/)
const recordPath = path.join(evidence, recordName)
assert.equal(existsSync(recordPath), false, `Refusing to overwrite evidence: ${recordPath}`)
const require = createRequire(import.meta.url)
const cli = path.join(
  path.dirname(require.resolve('electron-builder/package.json')),
  'out/cli/cli.js'
)
const electronPackage = require.resolve('electron/package.json')
const electronDist = path.join(path.dirname(electronPackage), 'dist')
const electronVersion = JSON.parse(readFileSync(electronPackage, 'utf8')).version
assert.equal(readFileSync(path.join(electronDist, 'version'), 'utf8').trim(), electronVersion)
const identity = getLocalBuildIdentity()
const appPath = path.join(output, 'mac-arm64/Dravion.app')
const record = {
  ...identity,
  startedAt: new Date().toISOString(),
  sourceRoot: root,
  electronDist,
  electronVersion,
  appPath,
  sourceManifest: JSON.parse(readFileSync(path.join(evidence, 'source-changes.json'), 'utf8')),
  passed: false,
  signatureVerified: false,
  failure: null,
  finishedAt: null
}
const env = {
  ...process.env,
  ORCA_BUILD_COMMIT: identity.commit,
  ORCA_LOCAL_BUILD_VERSION: identity.version,
  ORCA_BACKGROUND_LAUNCH: '1',
  CSC_NAME: '-',
  CSC_IDENTITY_AUTO_DISCOVERY: 'false',
  ORCA_COMPUTER_MACOS_SIGN_IDENTITY: '-'
}
try {
  for (const [program, args] of [
    [
      process.execPath,
      [
        cli,
        '--config',
        'config/electron-builder.config.cjs',
        '--mac',
        '--arm64',
        '--dir',
        '--publish',
        'never',
        `--config.directories.output=${output}`,
        `--config.electronDist=${electronDist}`
      ]
    ],
    ['/usr/bin/codesign', ['--verify', '--deep', '--strict', appPath]]
  ]) {
    const result = spawnSync(program, args, { cwd: root, stdio: 'inherit', env, timeout: 900_000 })
    if (result.error) {
      throw result.error
    }
    assert.equal(result.status, 0, `${program} exited ${result.status}`)
  }
  record.passed = true
  record.signatureVerified = true
} catch (error) {
  record.failure = String(error)
  throw error
} finally {
  record.finishedAt = new Date().toISOString()
  writeFileSync(recordPath, `${JSON.stringify(record, null, 2)}\n`, { flag: 'wx' })
}
console.log(JSON.stringify({ passed: record.passed, appPath, version: identity.version }))
