import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import ts from 'typescript-api'

const evidence = import.meta.dirname
const root = resolve(evidence, '../../../..')
const local = join(root, 'src/renderer/src/components/stats/t3-code')
const upstream = join(evidence, 'upstream')
const sourcePath = 'apps/web/src/components/usage/UsageProviderChart.tsx'
const sourceText = readFileSync(join(upstream, sourcePath), 'utf8')
const localText = readFileSync(join(local, 'UsageProviderChart.tsx'), 'utf8')
function parse(text) { return ts.createSourceFile('source.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX) }
function structural(node) {
  const children = []
  ts.forEachChild(node, (child) => { if (!ts.isJsxText(child) || child.text.trim()) children.push(structural(child)) })
  return { kind: ts.SyntaxKind[node.kind], ...(typeof node.text === 'string' ? { text: node.text } : {}), children }
}
function declarations(tree) {
  return new Map(tree.statements.filter(ts.isFunctionDeclaration).map((node) => [node.name.text, node]))
}
const source = declarations(parse(sourceText))
const port = declarations(parse(localText))
const checks = []
for (const [name, node] of source) {
  if (name === 'UsageChartTooltip' || name === 'UsageProviderChart') continue
  assert.ok(port.has(name), name + ' must be present')
  assert.deepEqual(structural(port.get(name)), structural(node), name + ' must preserve upstream AST')
  checks.push(name + ': exact upstream AST')
}
const sha = createHash('sha1').update('blob ' + Buffer.byteLength(sourceText) + '\0').update(sourceText).digest('hex')
assert.equal(sha, 'b19c479ccd4a3d036be8b1f87cc276e10fbe3c4e')

function classNames(node) {
  const values = []
  function visit(child) {
    if (ts.isJsxAttribute(child) && child.name.text === 'className' && child.initializer && ts.isStringLiteral(child.initializer)) values.push(child.initializer.text)
    ts.forEachChild(child, visit)
  }
  visit(node)
  return values.sort()
}
assert.deepEqual(classNames(parse(localText)), classNames(parse(sourceText)), 'chart and tooltip must retain every upstream layout class')
checks.push('Chart and tooltip: every literal layout class is identical to upstream; translation calls are host bridges')
const overviewSource = declarations(parse(readFileSync(join(upstream, 'apps/web/src/components/usage/UsagePage.tsx'), 'utf8'))).get('UsageOverview')
const overviewPort = declarations(parse(readFileSync(join(local, 'UsageOverviewView.tsx'), 'utf8'))).get('UsageOverviewView')
const upstreamClasses = classNames(overviewSource)
const portClasses = classNames(overviewPort)
const chatGptSharingClass = 'flex items-center justify-between gap-2 text-xs text-muted-foreground'
assert.equal(upstreamClasses.filter((value) => value === chatGptSharingClass).length, 1)
assert.equal(portClasses.filter((value) => value === 'inline-flex').length, 1)
assert.deepEqual(portClasses.filter((value) => value !== 'inline-flex'), upstreamClasses.filter((value) => value !== chatGptSharingClass), 'overview layout classes must match, except the documented host bridges')
checks.push('Overview: all layout classes match except the host tooltip trigger and unavailable ChatGPT sharing control')

for (const file of ['WorkspaceBreadcrumb.tsx', 'WorkspacePageContainer.tsx']) {
  const a = parse(readFileSync(join(upstream, 'apps/web/src/components', file), 'utf8'))
  const b = parse(readFileSync(join(local, file), 'utf8'))
  const withoutImports = (tree) => tree.statements.filter((node) => !ts.isImportDeclaration(node)).map(structural)
  assert.deepEqual(withoutImports(b), withoutImports(a), file + ' must preserve upstream structure')
  checks.push(file + ': exact upstream AST except imports')
}

function variables(tree) {
  return new Map(tree.statements.filter(ts.isVariableStatement).flatMap((statement) =>
    statement.declarationList.declarations.map((node) => [node.name.text, node.initializer])))
}
const brandSource = variables(parse(readFileSync(join(upstream, 'apps/web/src/components/Icons.tsx'), 'utf8')))
const brandPort = variables(parse(readFileSync(join(local, 'usage-provider-brand-icons.tsx'), 'utf8')))
for (const name of ['OpenAI', 'ClaudeAI', 'AntigravityIcon', 'ANTIGRAVITY_ICON_DATA_URL']) {
  assert.deepEqual(structural(brandPort.get(name)), structural(brandSource.get(name)), name + ' must preserve upstream artwork')
}
const iconData = variables(parse(readFileSync(join(local, 'usage-provider-icon-data.ts'), 'utf8')))
for (const provider of ['grok', 'cursor', 'opencode', 'pi', 'muse']) {
  const sourceTree = parse(readFileSync(join(upstream, 'packages/provider-' + provider + '/src/client.ts'), 'utf8'))
  const definition = [...variables(sourceTree).values()][0].arguments[0]
  const icon = definition.properties.find((property) => property.name.text === 'icon').initializer
  assert.deepEqual(structural(iconData.get(provider + 'Icon')), structural(icon), provider + ' must preserve upstream icon data')
}
const packageSource = declarations(parse(readFileSync(join(upstream, 'apps/web/src/components/chat/ProviderPackageIcon.tsx'), 'utf8'))).get('ProviderPackageIcon')
const packagePort = declarations(parse(readFileSync(join(local, 'ProviderPackageIcon.tsx'), 'utf8'))).get('ProviderPackageIcon')
assert.deepEqual(structural(packagePort), structural(packageSource), 'ProviderPackageIcon must preserve upstream rendering')
checks.push('All eight provider marks: exact upstream icon data and rendering AST; Antigravity embedded image identical')
assert.deepEqual(
  classNames(parse(readFileSync(join(local, 'UsageShareBar.tsx'), 'utf8'))),
  classNames(parse(readFileSync(join(upstream, 'apps/web/src/components/usage/UsageShareBar.tsx'), 'utf8'))),
  'share bar must preserve every upstream layout class',
)
checks.push('Share bar: every literal layout class is identical to upstream')

const files = []
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) walk(path)
    else {
      const bytes = readFileSync(path)
      files.push({ path: relative(upstream, path), bytes: bytes.length,
        gitBlob: createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex'),
        sha256: createHash('sha256').update(bytes).digest('hex') })
    }
  }
}
walk(upstream)
const result = { passed: true, repository: 'pingdotgg/t3code', commit: '34846ca8d66b90e6da7323c447e24c2631e50cf9', chartBlob: sha, checks, files }
writeFileSync(join(evidence, 'source-parity.json'), JSON.stringify(result, null, 2) + '\n')
console.log(JSON.stringify({ passed: result.passed, checks }, null, 2))
