const { createHash } = require('node:crypto')
const { readFileSync, statSync, writeFileSync } = require('node:fs')
const { join, basename, posix } = require('node:path')
const { parseArgs } = require('node:util')
const { extractFile, listPackage, statFile } = require('@electron/asar')
const { init, parse } = require('es-module-lexer')
const ts = require('typescript-api')

const { values } = parseArgs({ options: { label: { type: 'string' }, 'output-label': { type: 'string' } } })
if (!values.label || [values.label, values['output-label'] ?? values.label].some((label) => !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(label))) {
  throw new Error('Use --label <existing-compiled-provenance-prefix> [--output-label <new-prefix>]')
}
const evidence = __dirname
const previousFile = join(evidence, `${values.label}-compiled-provenance.json`)
const previous = JSON.parse(readFileSync(previousFile, 'utf8'))
const buildLogFile = join(evidence, 'renderer-build-after-gate.txt')
const buildLog = readFileSync(buildLogFile, 'utf8')
const archive = previous.archive
const digest = (value) => createHash('sha256').update(value).digest('hex')
const metadata = (file) => ({
  path: file,
  bytes: statSync(file).size,
  mtimeUtc: statSync(file).mtime.toISOString(),
  sha256: digest(readFileSync(file))
})
const pairKey = (name) => name.replace(/-[A-Za-z0-9_-]{8}(\.[^./]+)$/, '-HASH$1')
const candidates = previous.renderer.filter((item) => item.missing)
const pairs = candidates.map((item) => {
  const matches = previous.rendererExtraPackagedFiles.filter(
    (name) => pairKey(name) === pairKey(item.path)
  )
  if (matches.length !== 1) throw new Error(`Ambiguous renderer pairing: ${item.path}`)
  return { current: item.path, packaged: matches[0] }
})
const normalizeReferences = (value) => {
  let normalized = value
  for (const pair of pairs) {
    normalized = normalized.split(basename(pair.current)).join(basename(pair.packaged))
  }
  return normalized
}
const report = {
  checkedAtUtc: new Date().toISOString(),
  verifierSha256: digest(readFileSync(__filename)),
  compiledComparison: metadata(previousFile),
  rendererBuildLog: metadata(buildLogFile),
  archive: { path: archive, mtimeUtc: statSync(archive).mtime.toISOString() },
  currentSourceEvidence: [
    'src/renderer/src/components/code-mode/use-code-server-bridge.ts',
    'src/renderer/src/components/code-mode/use-code-workbench-bridge.ts',
    'src/renderer/src/components/native-chat/session/options/controls/use-native-chat-cc-switch.ts'
  ].map(metadata),
  currentBuildEvidence: ['out/renderer/index.html', 'out/renderer/.vite/manifest.json'].map(metadata),
  directComparisonPassed: previous.passed,
  exactRendererMatches: previous.renderer.filter((item) => item.identical).length,
  referenceRenameMethod: `Replace only the ${pairs.length} uniquely paired hashed basenames in current text with their packaged basename; no code, identifiers, whitespace or other content is normalized.`,
  pairs: [],
  samePathDifferences: [],
  importGraph: { parsedFiles: 0, staticImports: 0, literalDynamicImports: 0, templateLiteralImports: 0, missingLocalImports: [], externalImports: [], nonliteralDynamicImports: [] }
}
for (const pair of pairs) {
  const current = readFileSync(pair.current, 'utf8')
  const packaged = extractFile(archive, pair.packaged).toString()
  const normalized = normalizeReferences(current)
  let offset = 0
  while (offset < normalized.length && normalized[offset] === packaged[offset]) offset++
  report.pairs.push({
    ...pair,
    currentSha256: digest(current),
    packagedSha256: digest(packaged),
    normalizedCurrentSha256: digest(normalized),
    identicalAfterReferenceRename: normalized === packaged,
    packagedNameInBuildLog: buildLog.includes(pair.packaged),
    ...(normalized !== packaged ? {
      firstDifferenceOffset: offset,
      packagedExcerpt: packaged.slice(Math.max(0, offset - 140), offset + 500),
      currentExcerpt: normalized.slice(Math.max(0, offset - 140), offset + 500)
    } : {})
  })
}
for (const entry of previous.renderer.filter((item) => !item.identical && !item.missing)) {
  const current = readFileSync(entry.path, 'utf8')
  const packaged = extractFile(archive, entry.path).toString()
  const normalized = normalizeReferences(current)
  report.samePathDifferences.push({
    path: entry.path,
    identicalAfterReferenceRename: normalized === packaged,
    ...(entry.path.endsWith('.orca-web-client-files.json') ? {
      identicalManifestSetAfterReferenceRename:
        JSON.stringify(JSON.parse(normalized).sort()) === JSON.stringify(JSON.parse(packaged).sort())
    } : {})
  })
}

async function finish() {
  await init
  const files = new Set(listPackage(archive).map((name) => name.replace(/^\//, '')).filter(
    (name) => name.startsWith('out/renderer/') && !statFile(archive, name).files
  ))
  for (const name of files) {
    if (!/\.(?:js|mjs)$/.test(name)) continue
    const contents = extractFile(archive, name).toString()
    const [imports] = parse(contents, name)
    report.importGraph.parsedFiles++
    for (const item of imports) {
      if (item.d === -2) continue
      let specifier = item.n
      if (typeof specifier !== 'string') {
        const expressionText = contents.slice(item.s, item.e)
        const expressionFile = ts.createSourceFile('import-expression.js', expressionText, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS)
        const statement = expressionFile.statements[0]
        const expression = statement && ts.isExpressionStatement(statement) ? statement.expression : undefined
        if (expression && ts.isNoSubstitutionTemplateLiteral(expression)) {
          specifier = expression.text
          report.importGraph.templateLiteralImports++
        } else {
          report.importGraph.nonliteralDynamicImports.push({ file: name, expression: expressionText.slice(0, 240) })
          continue
        }
      }
      if (item.d === -1) report.importGraph.staticImports++
      else report.importGraph.literalDynamicImports++
      if (!specifier.startsWith('.') && !specifier.startsWith('/')) {
        report.importGraph.externalImports.push({ file: name, specifier })
        continue
      }
      const clean = specifier.split(/[?#]/, 1)[0]
      const target = specifier.startsWith('/')
        ? posix.join('out/renderer', clean)
        : posix.normalize(posix.join(posix.dirname(name), clean))
      if (!files.has(target)) report.importGraph.missingLocalImports.push({ file: name, specifier, target })
    }
  }
  const manifestName = 'out/renderer/.orca-web-client-files.json'
  const manifest = JSON.parse(extractFile(archive, manifestName).toString())
  report.webClientManifest = {
    entries: manifest.length,
    uniqueEntries: new Set(manifest).size,
    missing: manifest.filter((name) => !files.has(posix.join('out/renderer', name))),
    invalidPaths: manifest.filter((name) => typeof name !== 'string' || name.startsWith('/') || name.split('/').includes('..'))
  }
  const codePair = report.pairs.find((item) => /\/CodeModeHost-/.test(item.packaged))
  const code = extractFile(archive, codePair.packaged).toString()
  const source = ts.createSourceFile(codePair.packaged, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS)
  const recover = source.statements.filter(ts.isFunctionDeclaration).find((node) =>
    node.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.AsyncKeyword) && node.getText(source).includes('.recover(')
  )
  const bridge = source.statements.filter(ts.isFunctionDeclaration).find((node) =>
    node.getText(source).includes('document.visibilityState') && node.getText(source).includes('MutationObserver')
  )
  report.codeHooks = {
    packagedFile: codePair.packaged,
    identicalAfterReferenceRename: codePair.identicalAfterReferenceRename,
    moduleLevelAsyncRecoveryFunction: recover?.name?.text ?? null,
    recoveryFunctionExcerpt: recover?.getText(source) ?? null,
    frameBridgeFunction: bridge?.name?.text ?? null,
    frameBridgeDependencyExcerpt: bridge?.getText(source).slice(0, 1100) ?? null
  }
  report.rendererBuildGraphPass = report.importGraph.missingLocalImports.length === 0 && report.webClientManifest.missing.length === 0 && report.webClientManifest.invalidPaths.length === 0
  report.identifiedContentDifferences = report.pairs.filter((item) => !item.identicalAfterReferenceRename).map((item) => ({ current: item.current, packaged: item.packaged }))
  report.packagedRenamedFilesAllRecordedByBuild = report.pairs.every((item) => item.packagedNameInBuildLog)
  report.codeHookComparisonPass = Boolean(codePair.identicalAfterReferenceRename && recover && bridge)
  report.scope = 'Preserves the failed exact comparison against later out/renderer. Checks packaged graph integrity and isolates content changes; does not claim byte identity with current renderer.'
  const output = join(evidence, `${values['output-label'] ?? values.label}-renderer-reconciliation.json`)
  writeFileSync(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' })
  console.log(JSON.stringify({ evidence: output, directComparisonPassed: report.directComparisonPassed, exactRendererMatches: report.exactRendererMatches, renamedPairs: report.pairs.length, referenceOnlyPairs: report.pairs.filter((item) => item.identicalAfterReferenceRename).length, identifiedContentDifferences: report.identifiedContentDifferences, packagedRenamedFilesAllRecordedByBuild: report.packagedRenamedFilesAllRecordedByBuild, samePathDifferences: report.samePathDifferences, importGraph: report.importGraph, webClientManifest: report.webClientManifest, codeHooks: report.codeHooks, rendererBuildGraphPass: report.rendererBuildGraphPass, codeHookComparisonPass: report.codeHookComparisonPass }, null, 2))
  process.exitCode = report.rendererBuildGraphPass && report.codeHookComparisonPass && report.packagedRenamedFilesAllRecordedByBuild ? 0 : 1
}
finish().catch((error) => { console.error(error); process.exitCode = 1 })
