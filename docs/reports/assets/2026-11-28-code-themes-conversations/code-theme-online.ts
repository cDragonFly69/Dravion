import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { createNativeCodeActions } from './code-theme-native'

const EXTENSION_ID = 'zhuangtongfa.material-theme'
const METADATA_URL = `https://open-vsx.org/api/zhuangtongfa/material-theme/latest`

type ThemeMetadata = {
  namespace: string
  name: string
  displayName: string
  version: string
  license: string
  repository: string
  files: { download: string }
}

export async function verifyOnlineTheme(
  page: Page,
  profile: string,
  settings: string,
  evidence: string
) {
  const record: Record<string, unknown> = {
    startedAt: new Date().toISOString(),
    passed: false,
    requested: true,
    extensionId: EXTENSION_ID,
    installScope: 'Disposable Code project profile only'
  }
  try {
    const response = await fetch(METADATA_URL, {
      signal: AbortSignal.timeout(30_000),
      redirect: 'error'
    })
    assert.equal(response.ok, true, `Open VSX metadata returned ${response.status}`)
    const metadata = (await response.json()) as ThemeMetadata
    assert.equal(metadata.namespace, 'zhuangtongfa')
    assert.equal(metadata.name, 'material-theme')
    assert.equal(metadata.displayName, 'One Dark Pro')
    assert.equal(metadata.license, 'MIT')
    assert.match(metadata.version, /^\d+\.\d+\.\d+$/)
    assert.match(metadata.repository, /^https:\/\/github\.com\/Binaryify\/OneDark-Pro(?:\.git)?$/)
    const download = new URL(metadata.files.download)
    assert.equal(download.origin, 'https://open-vsx.org')
    assert.ok(
      download.pathname.startsWith(`/api/zhuangtongfa/material-theme/${metadata.version}/file/`)
    )
    record.metadata = {
      metadataUrl: METADATA_URL,
      version: metadata.version,
      license: metadata.license,
      repository: metadata.repository,
      download: metadata.files.download
    }
    const { frame, chooseTheme, browseThemes, searchThemes } = createNativeCodeActions(page)
    await browseThemes()
    await searchThemes(`@id:${EXTENSION_ID}`)
    const extension = frame
      .getByRole('list', { name: 'Extensions', exact: true })
      .getByRole('listitem')
      .filter({ hasText: 'One Dark Pro' })
    await expect(extension).toHaveCount(1, { timeout: 60_000 })
    await expect(extension).toContainText('zhuangtongfa')
    await page.screenshot({ path: path.join(evidence, '09-online-theme-search.png') })
    await extension.getByRole('button', { name: 'Install', exact: true }).click()
    const extensionDirectory = path.join(profile, 'extensions')
    const installed = () => {
      const entry = readdirSync(extensionDirectory).find(
        (name) =>
          name === `${EXTENSION_ID}-${metadata.version}` ||
          name.startsWith(`${EXTENSION_ID}-${metadata.version}-`)
      )
      return entry ? path.join(extensionDirectory, entry, 'package.json') : null
    }
    await expect
      .poll(
        async () => {
          const trust = frame.getByRole('button', {
            name: 'Trust Publisher & Install',
            exact: true
          })
          if (await trust.isVisible()) {
            await trust.click()
          }
          const manifest = installed()
          return manifest !== null && existsSync(manifest)
        },
        { timeout: 120_000 }
      )
      .toBe(true)
    const manifestPath = installed()
    assert.ok(manifestPath)
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      publisher: string
      name: string
      version: string
      contributes: { themes: { label: string }[] }
    }
    assert.equal(manifest.publisher, metadata.namespace)
    assert.equal(manifest.name, metadata.name)
    assert.equal(manifest.version, metadata.version)
    assert.ok(manifest.contributes.themes.some((theme) => theme.label === 'One Dark Pro'))
    const picker = frame.locator('.quick-input-widget')
    if (await picker.isVisible()) {
      await page.keyboard.press('Escape')
    }
    await chooseTheme('One Dark Pro', settings)
    await page.screenshot({ path: path.join(evidence, '10-online-theme-selected.png') })
    record.installed = {
      publisher: manifest.publisher,
      name: manifest.name,
      version: manifest.version,
      selectedTheme: 'One Dark Pro'
    }
    record.passed = true
  } catch (error) {
    record.failure = error instanceof Error ? error.stack : String(error)
    throw error
  } finally {
    record.completedAt = new Date().toISOString()
    writeFileSync(
      path.join(evidence, 'online-theme-result.json'),
      `${JSON.stringify(record, null, 2)}\n`,
      { flag: 'wx' }
    )
  }
  return record
}
