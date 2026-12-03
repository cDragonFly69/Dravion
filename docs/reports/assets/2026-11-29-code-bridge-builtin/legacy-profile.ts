import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { strToU8, zipSync } from 'fflate'
import { installFixtureTheme, type CodeThemeFixture } from '../2026-11-28-code-themes-conversations/code-theme-fixture'

export function seedLegacyBridge(fixture: CodeThemeFixture, evidence: string) {
  const installed = installFixtureTheme(fixture, fixture.temporary, evidence)
  const source = path.resolve('resources/code-workbench-extension')
  const manifest = JSON.parse(readFileSync(path.join(source, 'package.json'), 'utf8'))
  manifest.version = '1.0.0'
  const archive = path.join(fixture.temporary, 'legacy-bridge.vsix')
  const legacyBuiltins = path.join(fixture.temporary, 'legacy-builtins')
  mkdirSync(legacyBuiltins)
  writeFileSync(archive, zipSync({
    'extension/package.json': strToU8(JSON.stringify(manifest)),
    'extension/extension.cjs': readFileSync(path.join(source, 'extension.cjs')),
    'extension.vsixmanifest': strToU8('<?xml version="1.0"?><PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011"><Metadata><Identity Language="en-US" Id="dravion-workbench" Version="1.0.0" Publisher="dravion"/><DisplayName>Dravion Workbench</DisplayName><Description>Legacy bridge migration fixture</Description></Metadata><Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation><Dependencies/><Assets><Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/></Assets></PackageManifest>'),
    '[Content_Types].xml': strToU8('<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="json" ContentType="application/json"/><Default Extension="cjs" ContentType="application/javascript"/><Default Extension="vsixmanifest" ContentType="text/xml"/></Types>')
  }))
  execFileSync(path.join(fixture.runtime, 'lib/node'), [
    path.join(fixture.runtime, 'out/node/entry.js'), '--config', path.join(fixture.temporary, 'theme-install.yaml'),
    '--builtin-extensions-dir', legacyBuiltins,
    '--user-data-dir', path.join(installed.profile, 'user-data'),
    '--extensions-dir', path.join(installed.profile, 'extensions'), '--install-extension', archive, '--force'
  ], { env: fixture.env, encoding: 'utf8', timeout: 60_000, stdio: 'pipe' })
  const settings = JSON.stringify({ 'workbench.colorTheme': 'Solarized Light', 'editor.fontSize': 18 })
  writeFileSync(installed.settings, settings)
  const backup = path.join(installed.profile, 'user-data', 'draft-backup')
  writeFileSync(backup, 'Synthetic persisted draft, must be retained')
  const index = path.join(installed.profile, 'extensions/extensions.json')
  assert.ok(JSON.parse(readFileSync(index, 'utf8')).some((entry: any) => entry.identifier.id === 'dravion.dravion-workbench'))
  return () => {
    const entries = JSON.parse(readFileSync(index, 'utf8'))
    writeFileSync(path.join(evidence, 'migrated-extension-index.json'), JSON.stringify(entries, null, 2))
    assert.ok(!entries.some((entry: any) => entry.identifier.id === 'dravion.dravion-workbench'))
    assert.ok(entries.some((entry: any) => entry.identifier.id === 'dravion-test.code-theme-verification'))
    const preserved = JSON.parse(readFileSync(installed.settings, 'utf8'))
    assert.equal(preserved['workbench.colorTheme'], 'Solarized Light')
    assert.equal(preserved['editor.fontSize'], 18)
    assert.equal(readFileSync(backup, 'utf8'), 'Synthetic persisted draft, must be retained')
    return { legacyCopyRemoved: true, unrelatedExtensionPreserved: true, settingsPreserved: true, draftBackupPreserved: true }
  }
}
