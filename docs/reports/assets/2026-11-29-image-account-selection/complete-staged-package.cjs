// Resume this recorded local build after afterPack's terminal probe was denied by the sandbox.
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const { readFileSync, writeFileSync } = require('node:fs')
const path = require('node:path')

const root = path.resolve(__dirname, '../../../..')
const appPath = path.join(root, '.dravion/image-account-selection/package/mac-arm64/Dravion.app')
const archive = path.join(appPath, 'Contents/Resources/app.asar')
const stagedArchiveSha256 = '4e781e99a957fce76365113434fc31f8df96ccb3f5a5a42cc6c3f571cbcd41ff'
const version = '1.4.214-local.20261129.image-account-selection'
const action = process.argv[2]
const digest = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')

async function main() {
  assert.ok(
    ['terminal', 'structure', 'sign'].includes(action),
    'Expected terminal, structure or sign'
  )
  assert.equal(process.cwd(), root)
  assert.equal(digest(archive), stagedArchiveSha256, 'Staged package changed; rebuild normally')
  const sources = JSON.parse(readFileSync(path.join(__dirname, 'source-changes.json'), 'utf8'))
  for (const [file, sha256] of Object.entries(sources)) {
    assert.equal(digest(path.join(root, file)), sha256, `Source changed: ${file}`)
  }
  const originalFailure = readFileSync(
    path.join(__dirname, 'verification/package-build-sandbox.txt'),
    'utf8'
  )
  assert.ok(originalFailure.includes('listen EPERM'))
  assert.ok(originalFailure.includes('at packageMacTerminalHost'))
  const config = require(path.join(root, 'config/electron-builder.config.cjs'))
  assert.equal(config.mac.notarize, false, 'This resume is only for a local build')
  assert.equal(config.mac.hardenedRuntime, false)
  assert.equal(config.afterSign, undefined, 'A new afterSign hook requires a normal build')

  const record = {
    passed: false,
    action,
    startedUtc: new Date().toISOString(),
    appPath,
    version,
    appAsarSha256: stagedArchiveSha256,
    completionMode: 'Resume the recorded afterPack interruption without skipping its checks',
    checks: []
  }
  try {
    if (action === 'terminal') {
      const { verifyPackagedMacTerminalHostBoots } = require(
        path.join(
          root,
          'config/scripts/desktop-distribution/runtime-verification/verify-packaged-daemon-entry.cjs'
        )
      )
      const { verifyMacTerminalHost } = require(
        path.join(root, 'config/scripts/macos/terminal-host-bundle/macos-terminal-host-bundle.cjs')
      )
      await verifyPackagedMacTerminalHostBoots(appPath, { arch: 'arm64', required: true })
      record.checks.push('Packaged terminal host served a real PTY with OK 42')
      await verifyMacTerminalHost({
        appPath,
        arch: 'arm64',
        usageDescriptions: config.mac.extendInfo,
        expectedTeamId: null
      })
      record.checks.push(
        'Original terminal helper metadata, architecture, entitlements and signature checks passed'
      )
    } else {
      const terminal = JSON.parse(
        readFileSync(path.join(__dirname, 'package-terminal-result.json'), 'utf8')
      )
      assert.equal(terminal.passed, true, 'Complete the original terminal checks before signing')
      assert.equal(terminal.appAsarSha256, stagedArchiveSha256)
      const { Packager } = require('app-builder-lib/out/packager')
      const { MacPackager } = require('app-builder-lib/out/macPackager')
      const packager = new Packager({
        projectDir: root,
        config: {
          ...config,
          extraMetadata: { version },
          electronVersion: require('electron/package.json').version,
          mac: { ...config.mac, identity: '-', timestamp: 'none' }
        }
      })
      try {
        await packager.validateConfig()
        const mac = new MacPackager(packager)
        const {
          createElectronFrameworkSupport
        } = require('app-builder-lib/out/electron/ElectronFramework')
        const framework = await createElectronFrameworkSupport(packager.config, packager)
        assert.equal(framework.afterPack, undefined, 'A framework hook requires a normal build')
        assert.equal(config.electronFuses, undefined, 'New fuse settings require a normal build')
        assert.notEqual(config.asar, false)
        await mac.sanityCheckPackage(path.dirname(appPath), true, framework, false)
        record.checks.push(
          'Original electron-builder archive, package.json and entry-point checks passed; no pending framework or fuse hooks'
        )
        if (action === 'sign') {
          const identity = { name: '-' }
          // Reuse electron-builder's signing options, including existing helper exclusions and entitlements.
          const options = await mac.helper.buildSignOptions(
            appPath,
            identity,
            'distribution',
            false,
            mac.platformSpecificBuildOptions,
            null,
            3
          )
          await mac.doSign(options, mac.platformSpecificBuildOptions, identity)
          record.checks.push(
            'Completed the original local ad-hoc signing stage using electron-builder'
          )
        }
      } finally {
        await packager.tempDirManager.cleanup()
      }
    }
    assert.equal(digest(archive), stagedArchiveSha256)
    record.passed = true
  } catch (error) {
    record.failure = String(error)
    throw error
  } finally {
    record.finishedUtc = new Date().toISOString()
    writeFileSync(
      path.join(__dirname, `package-${action}-result.json`),
      JSON.stringify(record, null, 2) + '\n'
    )
  }
  console.log(JSON.stringify(record))
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
