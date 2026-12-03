const fs = require('node:fs')
const path = require('node:path')
const { spawnSync } = require('node:child_process')

async function main() {
  const { getLocalBuildIdentity } = await import(path.resolve('config/scripts/desktop-distribution/macos/build-mac-local.mjs'))
  const identity = getLocalBuildIdentity()
  const output = process.argv[2] || 'dist/Dravion-20261128-models'
  const appPath = path.resolve(output, 'mac-arm64/Dravion.app')
  const record = { ...identity, builtAt: new Date().toISOString(), appPath }
  const env = { ...process.env, ORCA_BUILD_COMMIT:identity.commit, ORCA_LOCAL_BUILD_VERSION:identity.version, ORCA_BACKGROUND_LAUNCH:'1', CSC_IDENTITY_AUTO_DISCOVERY:'false' }
  const cli = path.join(path.dirname(require.resolve('electron-builder/package.json')), 'out/cli/cli.js')
  for (const [program, args] of [
    [process.execPath, [cli, '--config', 'config/electron-builder.config.cjs', '--mac', '--arm64', '--dir', '--publish', 'never', `--config.directories.output=${output}`, '--config.electronDist=.dravion/landing-home/electron-dist']],
    ['/usr/bin/codesign', ['--force', '--deep', '--sign', '-', appPath]],
    ['/usr/bin/codesign', ['--verify', '--deep', '--strict', appPath]]
  ]) {
    const result = spawnSync(program, args, {stdio:'inherit', env})
    if (result.error) throw result.error
    if (result.status !== 0) throw new Error(`${program} exited ${result.status}`)
  }
  fs.writeFileSync('docs/reports/assets/2026-11-28-ccs-model-selection/app-package.json', JSON.stringify({...record,signatureVerified:true},null,2)+'\n')
  console.log(JSON.stringify(record))
}
main().catch(error => { console.error(error); process.exitCode = 1 })
