import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { Readable } from 'node:stream'
import { finished } from 'node:stream/promises'
import { createPackageFromStreams, extractFile, getRawHeader, listPackage, statFile } from '@electron/asar'
import { minimatch } from 'minimatch'
import config from '../../../../config/electron-builder.config.cjs'
import compatibility from '../../../../config/scripts/desktop-distribution/macos/mac-build-compatibility.cjs'
import { getLocalBuildIdentity } from '../../../../config/scripts/desktop-distribution/macos/build-mac-local.mjs'

const base = path.resolve('.dravion/provider-effort-picker/package/mac-arm64/Tavro.app')
const work = path.resolve('.dravion/translation-source-picker')
const bundle = path.join(work, 'package/mac-arm64/Tavro.app')
const res = 'Contents/Resources'
const archive = path.join(base, res, 'app.asar')
const receipt = JSON.parse(readFileSync(new URL('model-only-package.json', import.meta.url)))
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
assert.ok(receipt.passed && receipt.appAsarSha256 === hash(readFileSync(archive)))
assert.equal(existsSync(bundle), false)
const identity = { ...getLocalBuildIdentity(), architecture: 'arm64' }
const roots = ['out/main', 'out/preload', 'out/renderer']
const updated = (name) => roots.some((root) => name === root || name.startsWith(root + '/'))
const builtFiles = roots.flatMap((root) => readdirSync(root, { recursive: true }).map((name) => path.join(root, name)))
const excluded = config.files.filter((p) => typeof p === 'string' && p.startsWith('!')).map((p) => p.slice(1))
const previous = new Map(listPackage(archive).map((p) => [p.slice(1), statFile(archive, p.slice(1), false)]))
const entries = new Map()
let packedFiles = 0
function diskFile(name, file, unpacked) {
  const stat = lstatSync(file)
  assert.ok(stat.isFile(), name)
  return { path: name, type: 'file', unpacked, stat, streamGenerator: () => createReadStream(file) }
}
function bufferFile(name, bytes, unpacked, executable = false) {
  return { path: name, type: 'file', unpacked, stat: { size: bytes.length, mode: executable ? 0o755 : 0o644 }, streamGenerator: () => Readable.from([bytes]) }
}
for (const [name, entry] of previous) {
  if (updated(name)) continue
  assert.equal(entry.link, undefined, name)
  if (entry.files) {
    entries.set(name, { path: name, type: 'directory', unpacked: !!entry.unpacked })
    continue
  }
  if (name === 'package.json' || name === 'out/package.json') {
    const value = JSON.parse(extractFile(archive, name))
    assert.equal(value.version, receipt.version)
    entries.set(name, bufferFile(name, Buffer.from(JSON.stringify({ ...value, version: identity.version }, null, 2) + '\n'), !!entry.unpacked))
  } else if (entry.unpacked) {
    entries.set(name, diskFile(name, archive + '.unpacked/' + name, true))
  } else {
    entries.set(name, bufferFile(name, extractFile(archive, name), false, entry.executable))
  }
}
for (const name of [...roots, ...builtFiles]) {
  if (excluded.some((pattern) => minimatch(name, pattern, { dot: true }))) continue
  const stat = lstatSync(name)
  const old = previous.get(name)
  const unpacked = old ? !!old.unpacked : config.asarUnpack.some((pattern) => minimatch(name, pattern, { dot: true }))
  entries.set(name, stat.isDirectory() ? { path: name, type: 'directory', unpacked } : diskFile(name, name, unpacked))
}
mkdirSync(path.dirname(bundle), { recursive: true })
const temp = mkdtempSync(path.join(work, 'assembly-'))
try {
  const stagedArchive = path.join(temp, 'app.asar')
  const stream = await createPackageFromStreams(stagedArchive, [...entries.values()])
  await finished(stream)
  // The clone retains separately signed native helpers and post-pack resources outside ASAR.
  execFileSync('/bin/cp', ['-cRp', base, bundle])
  const resources = path.join(bundle, res)
  const dest = path.join(resources, 'app.asar')
  for (const root of [...roots, 'out/package.json']) {
    const from = stagedArchive + '.unpacked/' + root
    const to = dest + '.unpacked/' + root
    rmSync(to, { recursive: true, force: true })
    if (existsSync(from)) renameSync(from, to)
  }
  renameSync(stagedArchive, dest)
  for (const entry of entries.values()) {
    if (entry.type === 'file' && updated(entry.path)) {
      assert.equal(hash(extractFile(dest, entry.path)), hash(readFileSync(entry.path)), entry.path)
      packedFiles++
    }
  }
  const headerHash = hash(getRawHeader(dest).headerString)
  const info = path.join(bundle, 'Contents/Info.plist')
  for (const key of ['CFBundleShortVersionString', 'CFBundleVersion']) {
    execFileSync('/usr/libexec/PlistBuddy', ['-c', 'Set :' + key + ' ' + identity.version, info])
  }
  execFileSync('/usr/libexec/PlistBuddy', ['-c', 'Set :ElectronAsarIntegrity:Resources/app.asar:hash ' + headerHash, info])
  compatibility.writeMacBuildCompatibility(resources, identity)
  const result = { version: identity.version, basedOn: receipt.version, app: bundle, compiledFilesCompared: packedFiles, appAsarSha256: hash(readFileSync(dest)), headerHash, requiresSignature: true }
  writeFileSync(new URL('assembly-result.json', import.meta.url), JSON.stringify(result, null, 2) + '\n')
  console.log(JSON.stringify(result))
} finally {
  rmSync(temp, { recursive: true, force: true })
}
