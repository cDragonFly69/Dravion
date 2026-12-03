const { createHash } = require('node:crypto')
const {
  existsSync,
  lstatSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  statSync
} = require('node:fs')
const { join, relative, resolve } = require('node:path')
const runtimePin = require('../../config/code-server-runtime.json')

const repositoryRoot = resolve(__dirname, '../..')
const runtimeRoot = resolve(repositoryRoot, runtimePin.runtimeDirectory)
const metadataName = 'runtime.json'

function runtimeAsset(target) {
  if (!Object.hasOwn(runtimePin.architectures, target)) {
    throw new Error(
      `Unsupported code-server target ${target}; supported targets: ${Object.keys(runtimePin.architectures).join(', ')}`
    )
  }
  return runtimePin.architectures[target]
}

function runtimeFiles(target) {
  runtimeAsset(target)
  return [
    target.startsWith('win32-') ? 'bin/code-server.cmd' : 'bin/code-server',
    target.startsWith('win32-') ? 'lib/node.exe' : 'lib/node',
    'package.json',
    'out/node/entry.js',
    'lib/vscode/package.json',
    'lib/vscode/out/server-main.js',
    'lib/vscode/out/vs/workbench/api/node/extensionHostProcess.js',
    'lib/vscode/extensions/git/package.json',
    'lib/vscode/extensions/ms-vscode.js-debug/package.json',
    'LICENSE',
    'ThirdPartyNotices.txt'
  ]
}

function assertRuntimePayload(directory, target) {
  for (const relativePath of runtimeFiles(target)) {
    const file = join(directory, relativePath)
    if (!existsSync(file) || !statSync(file).isFile()) {
      throw new Error(`Missing code-server runtime file: ${file}`)
    }
  }
  const packageInfo = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'))
  const codeInfo = JSON.parse(readFileSync(join(directory, 'lib/vscode/package.json'), 'utf8'))
  if (packageInfo.version !== runtimePin.version || codeInfo.version !== runtimePin.codeVersion) {
    throw new Error(
      `Unexpected runtime versions: code-server ${packageInfo.version}, Code ${codeInfo.version}`
    )
  }
}

function assertRuntimeInstalled(
  directory = runtimeRoot,
  target = `${process.platform}-${process.arch}`
) {
  const asset = runtimeAsset(target)
  const metadataPath = join(directory, metadataName)
  if (!existsSync(metadataPath)) {
    throw new Error(
      `Missing code-server runtime; run npm run setup:code-server-runtime -- --target ${target}`
    )
  }
  const metadata = JSON.parse(readFileSync(metadataPath, 'utf8'))
  if (
    metadata.version !== runtimePin.version ||
    metadata.target !== target ||
    metadata.sha256 !== asset.sha256
  ) {
    throw new Error(
      `code-server runtime does not match ${target}/${runtimePin.version}; run npm run setup:code-server-runtime -- --target ${target}`
    )
  }
  assertRuntimePayload(directory, target)
  return metadata
}

// Run before codesign rewrites Mach-O signatures; every dependency must survive packaging.
function assertPackagedRuntimeMatchesSource(directory, source = runtimeRoot) {
  let files = 0
  const digest = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
  for (const entry of readdirSync(source, { recursive: true, withFileTypes: true })) {
    if (entry.isDirectory()) {
      continue
    }
    const original = join(entry.parentPath, entry.name)
    const target = join(directory, relative(source, original))
    const packaged = lstatSync(target, { throwIfNoEntry: false })
    const matches = entry.isSymbolicLink()
      ? packaged?.isSymbolicLink() && readlinkSync(original) === readlinkSync(target)
      : entry.isFile() && packaged?.isFile() && digest(original) === digest(target)
    if (!matches) {
      throw new Error(`Packaged code-server payload differs or is missing: ${target}`)
    }
    files++
  }
  return files
}

module.exports = {
  assertRuntimeInstalled,
  assertPackagedRuntimeMatchesSource,
  assertRuntimePayload,
  metadataName,
  repositoryRoot,
  runtimeAsset,
  runtimeFiles,
  runtimePin,
  runtimeRoot
}
