// Adapted from the model-picker package comparison; static evidence never proves runtime checks.
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const { readFileSync, readdirSync, writeFileSync, existsSync } = require('node:fs')
const path = require('node:path')
const { extractFile, listPackage, statFile } = require('@electron/asar')

const evidence = __dirname
const staticOnly = process.argv[3] === '--static-only'
assert.ok(process.argv[3] === undefined || staticOnly, 'Unknown comparison mode')
const destination = path.join(
  evidence,
  staticOnly ? 'package-content-incomplete.json' : 'package-content.json'
)
assert.equal(existsSync(destination), false, 'Refusing to overwrite package evidence')
const recordName = process.argv[2] ?? 'app-package.json'
assert.match(recordName, /^app-package(?:-[a-z0-9]+)*\.json$/)
const packaging = JSON.parse(readFileSync(path.join(evidence, recordName), 'utf8'))
if (!staticOnly) {
  assert.equal(packaging.passed, true, 'Packaging and signing must pass first')
  assert.equal(packaging.signatureVerified, true, 'Signing must be verified first')
}
const root = packaging.sourceRoot
const resources = path.join(packaging.appPath, 'Contents/Resources')
const archive = path.join(resources, 'app.asar')
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const walk = (directory) =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name)
    return entry.isDirectory() ? walk(file) : [file]
  })
const report = {
  checkedAt: new Date().toISOString(),
  boundary: staticOnly
    ? 'Static bytes only. This incomplete app has not passed packaging, signing or packaged UI checks.'
    : 'Static comparison of the signed app with the final build; UI execution has separate evidence.',
  packagingPassed: packaging.passed,
  signatureVerified: packaging.signatureVerified,
  archive,
  compiled: [],
  renderer: [],
  extension: [],
  sourceFilesUnchanged: packaging.sourceManifest.files.every(
    (item) => hash(readFileSync(path.join(root, item.path))) === item.afterSha256
  ),
  passed: false
}
for (const directory of ['out/main', 'out/preload', 'out/renderer']) {
  for (const file of walk(path.join(root, directory))) {
    if (file.endsWith('.map') || file.endsWith('.test.js') || file.includes('/.vite/')) {
      continue
    }
    if (directory !== 'out/renderer' && !/\.(c?js)$/.test(file)) {
      continue
    }
    const name = path.relative(root, file)
    const source = readFileSync(file)
    const packaged = extractFile(archive, name)
    report[directory === 'out/renderer' ? 'renderer' : 'compiled'].push({
      path: name,
      sha256: hash(source),
      identical: source.equals(packaged)
    })
  }
}
for (const file of walk(path.join(root, 'resources/code-workbench-extension'))) {
  const name = path.relative(path.join(root, 'resources'), file)
  const source = readFileSync(file)
  report.extension.push({
    path: name,
    sha256: hash(source),
    identical: source.equals(readFileSync(path.join(resources, name)))
  })
}
const rendererNames = new Set(report.renderer.map((item) => item.path))
report.extraRendererFiles = listPackage(archive)
  .map((name) => name.replace(/^\//, ''))
  .filter(
    (name) =>
      name.startsWith('out/renderer/') && !statFile(archive, name).files && !rendererNames.has(name)
  )
const identity = JSON.parse(readFileSync(path.join(resources, 'orca-local-build.json'), 'utf8'))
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
  [...report.compiled, ...report.renderer, ...report.extension].every((row) => row.identical) &&
  report.extraRendererFiles.length === 0 &&
  report.sourceFilesUnchanged &&
  report.identity.matches
writeFileSync(destination, `${JSON.stringify(report, null, 2)}\n`, { flag: 'wx' })
console.log(
  JSON.stringify({
    passed: report.passed,
    boundary: report.boundary,
    compiled: report.compiled.length,
    renderer: report.renderer.length,
    extension: report.extension.length,
    sourceFilesUnchanged: report.sourceFilesUnchanged,
    identity: report.identity
  })
)
assert.equal(report.passed, true)
