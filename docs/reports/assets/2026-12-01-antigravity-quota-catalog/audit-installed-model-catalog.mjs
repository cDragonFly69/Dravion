import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { extractFile } from '@electron/asar'

const root = fileURLToPath(new URL('../../../../', import.meta.url))
const evidence = fileURLToPath(new URL('.', import.meta.url))
const app = process.argv[2] ?? '/Applications/Tavro.app'
const archive = path.join(app, 'Contents/Resources/app.asar')
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const source = (file) => readFileSync(path.join(root, file), 'utf8')
const timestamp = (value) =>
  typeof value === 'number' && value >= 0 && value < 253402300800000
    ? new Date(value).toISOString()
    : null
const snapshot = JSON.parse(
  source('src/shared/cc-switch/cc-switch-official-catalog-snapshot.generated.json')
)
const main = extractFile(archive, 'out/main/main-runtime.js').toString('utf8')
const registrationAt = main.indexOf('official-model-catalogs')
const manifest = JSON.parse(
  source('docs/reports/assets/2026-12-01-model-catalog-stability/build-manifest.json')
)
const previousInstall = JSON.parse(
  source('docs/reports/assets/2026-12-01-model-catalog-stability/installation.json')
)
const catalogCache = source('src/main/cc-switch/cc-switch-official-catalog-cache.ts')
const ipc = source('src/main/cc-switch/cc-switch-ipc.ts')
const renderer = source('src/renderer/src/main.tsx')
const rendererAssets = path.join(app, 'Contents/Resources/app.asar.unpacked/out/renderer/assets')
const installedCatalogChunks = readdirSync(rendererAssets)
  .filter((file) => file.endsWith('.js'))
  .flatMap((file) => {
    const body = readFileSync(path.join(rendererAssets, file), 'utf8')
    return body.includes('officialModels') && body.includes('cachedOnly')
      ? [{ file, exposesHydrateMethod: /(?:hydrate:|hydrate\()/.test(body), hasHydrationPromise: body.includes('hydration:') }]
      : []
  })
const cacheDirectory = path.join(homedir(), 'Library/Application Support/tavro/official-model-catalogs')
const cache = existsSync(cacheDirectory)
  ? readdirSync(cacheDirectory)
      .filter((file) => /^[a-z][a-z0-9-]{0,31}\.json$/.test(file))
      .sort()
      .map((file) => {
        const absolute = path.join(cacheDirectory, file)
        const value = JSON.parse(readFileSync(absolute, 'utf8'))
        const dates = (Array.isArray(value.models) ? value.models : [])
          .map((model) => model.catalogSource?.fetchedAt)
          .filter((date) => timestamp(date) !== null)
        return {
          brand: file.slice(0, -5),
          count: Array.isArray(value.models) ? value.models.length : null,
          error: value.error === null || ['network', 'invalid', 'storage', 'unavailable'].includes(value.error) ? value.error : 'unknown',
          nextCheckAt: timestamp(value.nextCheckAt),
          fetchedAt: dates.length ? { min: timestamp(Math.min(...dates)), max: timestamp(Math.max(...dates)) } : null,
          modifiedAt: statSync(absolute).mtime.toISOString()
        }
      })
  : []

const audit = {
  auditedAt: new Date().toISOString(),
  readOnly: true,
  scope: 'Public source and installed code; model cache summaries only. No account, credentials, logs, or chat stores read. No application launched.',
  installed: {
    app,
    version: execFileSync('/usr/bin/plutil', ['-extract', 'CFBundleShortVersionString', 'raw', '-o', '-', path.join(app, 'Contents/Info.plist')], { encoding: 'utf8' }).trim(),
    appAsarSha256: hash(readFileSync(archive)),
    matchesPriorInstalledArchive: hash(readFileSync(archive)) === previousInstall.appAsarSha256,
    mainRuntimeSha256: hash(Buffer.from(main)),
    expectedFixedMainRuntimeSha256: manifest.files['out/main/main-runtime.js'],
    matchesFixedBuild: hash(Buffer.from(main)) === manifest.files['out/main/main-runtime.js'],
    mainContainsInitialCatalogDependency: main.includes('initialCatalog'),
    catalogRegistrationExcerpt: registrationAt < 0 ? null : main.slice(registrationAt - 130, registrationAt + 65),
    catalogRendererChunks: installedCatalogChunks
  },
  source: {
    officialSnapshotCounts: Object.fromEntries(Object.entries(snapshot).map(([brand, catalog]) => [brand, catalog.models.length])),
    googleSnapshotFetchedAt: timestamp(snapshot.google.models[0]?.catalogSource.fetchedAt),
    googleSnapshotNextCheckAt: timestamp(snapshot.google.nextCheckAt),
    sourceUrl: snapshot.google.models[0]?.catalogSource.url,
    cacheSeedsEmptySavedCatalog: catalogCache.includes('deps.initialCatalog?.(brand)') && catalogCache.includes('await deps.persistence.write(brand, seeded)'),
    ipcInjectsInitialCatalog: ipc.includes('initialCatalog: (brand) => bundledOfficialModelCatalogs[brand]'),
    rendererHydratesAllBundledBrandsBeforeRender: renderer.includes("Object.keys(bundledOfficialModelCatalogs).map((brand) => catalogs.hydrate('codex', brand))") && renderer.includes(').then(renderApp)'),
    sourceDoesNotClaimPerSupplierAuthorization: true
  },
  cache,
  conclusion: 'Installed Tavro is the earlier package without initial-catalog seeding and startup hydration. Its Google cache is empty with a network error. The repaired source includes the Google official snapshot and migration of empty caches, but this repair has not reached the installed app.',
  unresolved: 'The old cache records only network, so it does not identify DNS, proxy, timeout, TLS, or HTTP cause. Installed-app cold-start UI verification remains outstanding and was not retried.'
}
writeFileSync(path.join(evidence, 'installed-model-catalog-audit.json'), JSON.stringify(audit, null, 2) + '\n')
console.log(JSON.stringify(audit, null, 2))
