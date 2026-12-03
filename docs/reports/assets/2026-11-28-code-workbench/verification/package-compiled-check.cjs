const { createHash } = require('node:crypto')
const { existsSync, readFileSync, readdirSync, writeFileSync } = require('node:fs')
const { join, relative, resolve } = require('node:path')
const { parseArgs } = require('node:util')
const { extractFile, listPackage, statFile } = require('@electron/asar')

const { values } = parseArgs({
  options: {
    app: { type: 'string' },
    label: { type: 'string' },
    identity: { type: 'string', default: join(__dirname, 'build-identity.json') }
  }
})
if (!values.app || !values.label || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(values.label)) {
  throw new Error('Use --app <bundle> --label <simple-evidence-prefix> [--identity <build-json>]')
}
const root = resolve(__dirname, '../../../../..')
const resources = join(resolve(values.app), 'Contents/Resources')
const archive = join(resources, 'app.asar')
const evidence = __dirname
const destination = join(evidence, `${values.label}-compiled-provenance.json`)
if (existsSync(destination)) throw new Error(`Refusing to overwrite evidence: ${destination}`)
const sha = (data) => createHash('sha256').update(data).digest('hex')
const report = { checkedAtUtc: new Date().toISOString(), label: values.label, verifierSha256: sha(readFileSync(__filename)), archive, compiled: [], renderer: [], rendererExcluded: [], rendererExtraPackagedFiles: [], extension: [], sourceMaps: [], retiredSourcesInMaps: [] }

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const target = join(directory, entry.name)
    return entry.isDirectory() ? walk(target) : [target]
  })
}

for (const file of [...walk(join(root, 'out/main')), ...walk(join(root, 'out/preload'))]) {
  if (!file.endsWith('.js') && !file.endsWith('.cjs')) continue
  const name = relative(root, file)
  const compiled = readFileSync(file)
  const packaged = extractFile(archive, name)
  const info = statFile(archive, name)
  report.compiled.push({ path: name, bytes: compiled.length, compiledSha256: sha(compiled), packagedSha256: sha(packaged), identical: compiled.equals(packaged), unpacked: !!info.unpacked })
}

const packagedRendererFiles = new Set(
  listPackage(archive)
    .map((name) => name.replace(/^\//, ''))
    .filter((name) => name.startsWith('out/renderer/') && !statFile(archive, name).files)
)
const rendererConfig = readFileSync(join(root, 'config/electron-builder.config.cjs'), 'utf8')
for (const file of walk(join(root, 'out/renderer'))) {
  const name = relative(root, file)
  const compiled = readFileSync(file)
  const exclusions = [
    [name.startsWith('out/renderer/.vite/'), '!out/renderer/.vite{,/**/*}'],
    [name.endsWith('.map'), '!out/**/*.map'],
    [name.endsWith('.test.js'), '!out/**/*.test.js']
  ]
  const exclusion = exclusions.find(([matches]) => matches)?.[1]
  if (exclusion) {
    if (!rendererConfig.includes(exclusion)) throw new Error(`Packaging exclusion is no longer configured: ${exclusion}`)
    report.rendererExcluded.push({ path: name, bytes: compiled.length, sha256: sha(compiled), configuredExclusion: exclusion })
    continue
  }
  if (!packagedRendererFiles.delete(name)) {
    report.renderer.push({ path: name, bytes: compiled.length, compiledSha256: sha(compiled), identical: false, missing: true })
    continue
  }
  const packaged = extractFile(archive, name)
  const info = statFile(archive, name)
  report.renderer.push({ path: name, bytes: compiled.length, compiledSha256: sha(compiled), packagedSha256: sha(packaged), identical: compiled.equals(packaged), unpacked: !!info.unpacked })
}
report.rendererExtraPackagedFiles = [...packagedRendererFiles].sort()

for (const name of ['package.json', 'extension.cjs']) {
  const source = readFileSync(join(root, 'resources/code-workbench-extension', name))
  const packaged = readFileSync(join(resources, 'code-workbench-extension', name))
  report.extension.push({ path: name, sourceSha256: sha(source), packagedSha256: sha(packaged), identical: source.equals(packaged) })
}

const required = [
  'src/main/code-workbench/code-server-auth.ts',
  'src/main/code-workbench/code-server-extension-bridge.ts',
  'src/main/code-workbench/code-server-ipc.ts',
  'src/main/code-workbench/code-server-install-bridge.ts',
  'src/main/code-workbench/code-server-manager.ts',
  'src/main/code-workbench/code-server-process.ts',
  'src/main/code-workbench/code-server-runtime.ts',
  'src/main/code-workbench/code-server-session.ts',
  'src/main/code-workbench/code-server-supervisor-entry.ts',
  'src/main/code-workbench/code-server-validation.ts',
  'src/main/worker-threads/forked-child-entry-path.ts',
  'src/main/ipc/register-core-handlers/register-core-handlers.ts'
]
for (const file of walk(join(root, 'out/main')).filter((file) => file.endsWith('.map'))) {
  const map = JSON.parse(readFileSync(file, 'utf8'))
  for (let index = 0; index < (map.sources ?? []).length; index++) {
    const source = resolve(file, '..', map.sourceRoot ?? '', map.sources[index])
    const name = relative(root, source)
    if (name === 'src/main/ipc/register-core-handlers/dravion-handler-registration.ts') {
      report.retiredSourcesInMaps.push({ path: name, map: relative(root, file) })
    }
    if (!required.includes(name)) continue
    const current = readFileSync(source, 'utf8')
    const embedded = map.sourcesContent?.[index]
    report.sourceMaps.push({ path: name, map: relative(root, file), sourceSha256: sha(current), embeddedSourceSha256: typeof embedded === 'string' ? sha(embedded) : null, identical: current === embedded })
  }
}
report.requiredSourcesWithoutMaps = required.filter((name) => !report.sourceMaps.some((item) => item.path === name))
const build = JSON.parse(readFileSync(resolve(values.identity), 'utf8'))
const packagedBuild = JSON.parse(readFileSync(join(resources, 'orca-local-build.json'), 'utf8'))
const packagedPackage = JSON.parse(extractFile(archive, 'package.json').toString())
report.buildIdentity = { recorded: build, packaged: { version: packagedBuild.version, commit: packagedBuild.commit, architecture: packagedBuild.architecture, buildId: packagedBuild.buildId }, packageVersion: packagedPackage.version, matches: build.version === packagedBuild.version && build.commit === packagedBuild.commit && packagedPackage.version === build.version }
report.passed = report.compiled.every((item) => item.identical) && report.renderer.length > 0 && report.renderer.every((item) => item.identical) && report.rendererExtraPackagedFiles.length === 0 && report.extension.every((item) => item.identical) && report.sourceMaps.every((item) => item.identical) && report.requiredSourcesWithoutMaps.length === 0 && report.retiredSourcesInMaps.length === 0 && report.buildIdentity.matches
writeFileSync(destination, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' })
console.log(`Evidence: ${destination}`)
console.log(JSON.stringify({ passed: report.passed, compiledFiles: report.compiled.length, compiledMismatches: report.compiled.filter((item) => !item.identical), rendererFiles: report.renderer.length, rendererMismatches: report.renderer.filter((item) => !item.identical), rendererExcluded: report.rendererExcluded, rendererExtraPackagedFiles: report.rendererExtraPackagedFiles, extension: report.extension, sourceMaps: report.sourceMaps, requiredSourcesWithoutMaps: report.requiredSourcesWithoutMaps, retiredSourcesInMaps: report.retiredSourcesInMaps, buildIdentity: report.buildIdentity }, null, 2))
process.exitCode = report.passed ? 0 : 1
