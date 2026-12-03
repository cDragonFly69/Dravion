const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { test } = require('node:test')
const { alignMacHelperBundleNames } = require('./macos-helper-identity.cjs')

function fixture(t, runtimeName = 'Dravion') {
  const app = mkdtempSync(join(tmpdir(), 'tavro-helper-identity-'))
  t.after(() => rmSync(app, { recursive: true, force: true }))
  const contents = join(app, 'Contents')
  mkdirSync(join(contents, 'Frameworks'), { recursive: true })
  writeFileSync(join(contents, 'Info.plist'), JSON.stringify({ CFBundleName: runtimeName }))
  for (const suffix of [' Helper', ' Helper (GPU)', ' Helper (Renderer)', ' Helper (Plugin)']) {
    const name = `Tavro${suffix}`
    const helper = join(contents, 'Frameworks', `${name}.app`, 'Contents')
    mkdirSync(join(helper, 'MacOS'), { recursive: true })
    writeFileSync(join(helper, 'MacOS', name), 'fixture executable')
    writeFileSync(
      join(helper, 'Info.plist'),
      JSON.stringify({
        CFBundleExecutable: name,
        CFBundleDisplayName: name,
        CFBundleIdentifier: `test${suffix}`
      })
    )
  }
  return app
}

test(
  'Electron can resolve every Helper using the stable bundle name while display names stay Tavro',
  { skip: process.platform !== 'darwin' },
  (t) => {
    const app = fixture(t)
    alignMacHelperBundleNames(app, 'Tavro')
    for (const suffix of [' Helper', ' Helper (GPU)', ' Helper (Renderer)', ' Helper (Plugin)']) {
      const helper = join(app, 'Contents', 'Frameworks', `Dravion${suffix}.app`, 'Contents')
      const info = JSON.parse(
        execFileSync(
          '/usr/bin/plutil',
          ['-convert', 'json', '-o', '-', join(helper, 'Info.plist')],
          { encoding: 'utf8' }
        )
      )
      assert.equal(info.CFBundleExecutable, `Dravion${suffix}`)
      assert.equal(info.CFBundleDisplayName, `Tavro${suffix}`)
      assert.equal(info.CFBundleIdentifier, `test${suffix}`)
      assert.ok(existsSync(join(helper, 'MacOS', info.CFBundleExecutable)))
    }
  }
)

test(
  'ordinary same-name bundles keep their original Helper layout',
  { skip: process.platform !== 'darwin' },
  (t) => {
    const app = fixture(t, 'Tavro')
    alignMacHelperBundleNames(app, 'Tavro')
    assert.ok(
      existsSync(join(app, 'Contents/Frameworks/Tavro Helper.app/Contents/MacOS/Tavro Helper'))
    )
  }
)

test(
  'a malformed bundle fails instead of shipping a missing Helper',
  { skip: process.platform !== 'darwin' },
  (t) => {
    const app = fixture(t)
    rmSync(join(app, 'Contents/Frameworks/Tavro Helper.app'), { recursive: true })
    assert.throws(
      () => alignMacHelperBundleNames(app, 'Tavro'),
      /missing its primary Electron Helper/
    )
  }
)
