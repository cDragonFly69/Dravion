const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const { readFileSync, readdirSync, writeFileSync } = require('node:fs')
const path = require('node:path')
const { extractFile, listPackage, statFile } = require('@electron/asar')

const evidence = __dirname
const release = JSON.parse(readFileSync(path.join(evidence, 'release-snapshot.json'), 'utf8'))
const packaging = JSON.parse(readFileSync(path.join(evidence, 'app-package.json'), 'utf8'))
const root = release.snapshotRoot
const archive = path.join(packaging.appPath, 'Contents/Resources/app.asar')
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const walk = (directory) =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name)
    return entry.isDirectory() ? walk(file) : [file]
  })
const report = {
  checkedAt: new Date().toISOString(),
  boundary:
    'Static content comparison only; packaging stopped at the sandbox-denied terminal-host socket probe. This is not a signed or runtime-verified release.',
  archive,
  compiled: [],
  renderer: [],
  sources: [],
  passed: false,
  readyToInstall: false
}
for (const directory of ['out/main', 'out/preload', 'out/renderer']) {
  for (const file of walk(path.join(root, directory))) {
    if (file.endsWith('.map') || file.endsWith('.test.js') || file.includes('/.vite/')) continue
    if (directory !== 'out/renderer' && !/\.(c?js)$/.test(file)) continue
    const name = path.relative(root, file)
    const source = readFileSync(file)
    const packaged = extractFile(archive, name)
    const row = { path: name, sha256: hash(source), identical: source.equals(packaged) }
    report[directory === 'out/renderer' ? 'renderer' : 'compiled'].push(row)
  }
}
const rendererNames = new Set(report.renderer.map((item) => item.path))
report.extraRendererFiles = listPackage(archive)
  .map((name) => name.replace(/^\//, ''))
  .filter(
    (name) =>
      name.startsWith('out/renderer/') && !statFile(archive, name).files && !rendererNames.has(name)
  )
const required = Object.keys(release.changes).filter(
  (name) =>
    (name.startsWith('src/main/') || name.startsWith('src/shared/')) && !name.endsWith('.test.ts')
)
for (const file of walk(path.join(root, 'out/main')).filter((name) => name.endsWith('.map'))) {
  const map = JSON.parse(readFileSync(file, 'utf8'))
  for (const [index, name] of map.sources.entries()) {
    const source = path.resolve(path.dirname(file), map.sourceRoot ?? '', name)
    const relative = path.relative(root, source)
    if (!required.includes(relative)) continue
    report.sources.push({
      path: relative,
      identical: map.sourcesContent[index] === readFileSync(source, 'utf8')
    })
  }
}
report.missingSources = required.filter((name) => !report.sources.some((row) => row.path === name))
const identity = JSON.parse(
  readFileSync(path.join(packaging.appPath, 'Contents/Resources/orca-local-build.json'), 'utf8')
)
const packageVersion = JSON.parse(extractFile(archive, 'package.json').toString()).version
report.identity = {
  version: identity.version,
  commit: identity.commit,
  matches:
    identity.version === packaging.version &&
    identity.commit === packaging.commit &&
    packageVersion === packaging.version
}
report.passed =
  [...report.compiled, ...report.renderer, ...report.sources].every((row) => row.identical) &&
  report.extraRendererFiles.length === 0 &&
  report.missingSources.length === 0 &&
  report.identity.matches
writeFileSync(path.join(evidence, 'package-content.json'), JSON.stringify(report, null, 2) + '\n')
console.log(
  JSON.stringify({
    passed: report.passed,
    readyToInstall: false,
    compiled: report.compiled.length,
    renderer: report.renderer.length,
    mappedSources: report.sources.length,
    missingSources: report.missingSources,
    identity: report.identity
  })
)
assert.equal(report.passed, true)
