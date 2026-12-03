const fs = require('node:fs')
const path = require('node:path')
const { spawnSync } = require('node:child_process')

async function main() {
  const evidence = __dirname
  const release = JSON.parse(fs.readFileSync(path.join(evidence, 'release-snapshot.json'), 'utf8'))
  process.chdir(release.sourceRoot)
  const { getLocalBuildIdentity } = await import(
    path.join(release.snapshotRoot, 'config/scripts/desktop-distribution/macos/build-mac-local.mjs')
  )
  const identityPath = path.join(evidence, 'build-identity.json')
  const identity = fs.existsSync(identityPath)
    ? JSON.parse(fs.readFileSync(identityPath, 'utf8'))
    : getLocalBuildIdentity()
  fs.writeFileSync(identityPath, JSON.stringify(identity, null, 2) + '\n')
  const output = path.join(release.sourceRoot, 'dist/Dravion-20261128-picker')
  const appPath = path.join(output, 'mac-arm64/Dravion.app')
  const record = {
    ...identity,
    startedAt: new Date().toISOString(),
    sourceSnapshot: release.snapshotRoot,
    appPath,
    passed: false
  }
  process.chdir(release.snapshotRoot)
  const env = {
    ...process.env,
    ORCA_BUILD_COMMIT: identity.commit,
    ORCA_LOCAL_BUILD_VERSION: identity.version,
    ORCA_BACKGROUND_LAUNCH: '1',
    CSC_NAME: '-',
    CSC_IDENTITY_AUTO_DISCOVERY: 'false',
    ORCA_COMPUTER_MACOS_SIGN_IDENTITY: '-'
  }
  const cli = path.join(
    path.dirname(require.resolve('electron-builder/package.json')),
    'out/cli/cli.js'
  )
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
          '--config.electronDist=.dravion/landing-home/electron-dist'
        ]
      ],
      ['/usr/bin/codesign', ['--force', '--deep', '--sign', '-', appPath]],
      ['/usr/bin/codesign', ['--verify', '--deep', '--strict', appPath]]
    ]) {
      const result = spawnSync(program, args, { stdio: 'inherit', env })
      if (result.error) throw result.error
      if (result.status !== 0) throw new Error(`${program} exited ${result.status}`)
    }
    record.passed = true
    record.signatureVerified = true
  } catch (error) {
    record.failure = String(error)
    throw error
  } finally {
    record.finishedAt = new Date().toISOString()
    fs.writeFileSync(
      path.join(evidence, 'app-package.json'),
      JSON.stringify(record, null, 2) + '\n'
    )
  }
  console.log(JSON.stringify(record))
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
