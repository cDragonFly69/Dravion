const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { test } = require('node:test')
const { writeMacLocalizedAppName } = require('./macos-localized-app-name.cjs')

test(
  'localizes every shipped macOS language without changing the encryption identity',
  {
    skip: process.platform !== 'darwin'
  },
  (t) => {
    const app = mkdtempSync(join(tmpdir(), 'tavro-localized-name-'))
    t.after(() => rmSync(app, { recursive: true, force: true }))
    const contents = join(app, 'Contents')
    const resources = join(contents, 'Resources')
    for (const locale of ['fr', 'zh_CN']) {
      mkdirSync(
        join(contents, 'Frameworks/Electron Framework.framework/Resources', `${locale}.lproj`),
        { recursive: true }
      )
    }
    mkdirSync(join(resources, 'fr.lproj'), { recursive: true })
    const rawIdentity = JSON.stringify({
      CFBundleName: 'Dravion',
      CFBundleIdentifier: 'com.stablyai.tavro'
    })
    writeFileSync(join(contents, 'Info.plist'), rawIdentity)
    writeFileSync(
      join(resources, 'fr.lproj/InfoPlist.strings'),
      JSON.stringify({ NSCameraUsageDescription: 'Existing permission copy' })
    )
    assert.deepEqual(writeMacLocalizedAppName(app, 'Tavro'), [
      'en.lproj',
      'fr.lproj',
      'zh_CN.lproj'
    ])
    assert.equal(readFileSync(join(contents, 'Info.plist'), 'utf8'), rawIdentity)
    for (const locale of ['en', 'fr', 'zh_CN']) {
      const info = JSON.parse(
        execFileSync(
          '/usr/bin/plutil',
          ['-convert', 'json', '-o', '-', join(resources, `${locale}.lproj/InfoPlist.strings`)],
          { encoding: 'utf8' }
        )
      )
      assert.equal(info.CFBundleName, 'Tavro')
      assert.equal(info.CFBundleDisplayName, 'Tavro')
      if (locale === 'fr') {
        assert.equal(info.NSCameraUsageDescription, 'Existing permission copy')
      }
    }
    assert.deepEqual(writeMacLocalizedAppName(app, 'Tavro'), [
      'en.lproj',
      'fr.lproj',
      'zh_CN.lproj'
    ])
  }
)
