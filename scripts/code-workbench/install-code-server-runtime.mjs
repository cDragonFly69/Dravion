import { lstat, mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join, posix, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { x as extract } from 'tar'
import { sha256File } from '../../config/scripts/node-runtime/archive-identity/update-node-runtime-pin.mjs'
import { downloadRuntimeArchive } from './download-runtime-archive.mjs'
import manifest from './runtime-manifest.cjs'

const {
  assertRuntimeInstalled,
  assertRuntimePayload,
  metadataName,
  runtimeAsset,
  runtimeFiles,
  runtimePin,
  runtimeRoot
} = manifest
const { values } = parseArgs({
  options: {
    target: { type: 'string', default: `${process.platform}-${process.arch}` },
    archive: { type: 'string' },
    concurrency: { type: 'string', default: '8' }
  }
})
const target = values.target
const asset = runtimeAsset(target)
const cacheDirectory = join(dirname(runtimeRoot), 'code-server-downloads')
const archive = values.archive ? resolve(values.archive) : join(cacheDirectory, asset.asset)

async function installedRuntime() {
  try {
    await lstat(runtimeRoot)
  } catch (error) {
    if (error.code === 'ENOENT') {
      return undefined
    }
    throw error
  }
  const metadata = assertRuntimeInstalled(runtimeRoot, target)
  for (const file of runtimeFiles(target)) {
    if (metadata.fileSha256?.[file] !== (await sha256File(join(runtimeRoot, file)))) {
      throw new Error(`Installed runtime file differs from verified archive: ${file}`)
    }
  }
  return metadata
}

if (await installedRuntime()) {
  console.log(
    JSON.stringify({
      status: 'already-installed',
      runtimeRoot,
      target,
      version: runtimePin.version
    })
  )
} else {
  if (!values.archive) {
    await downloadRuntimeArchive(asset, archive, Number(values.concurrency))
  }
  const archiveInfo = await lstat(archive)
  if (
    !archiveInfo.isFile() ||
    archiveInfo.size !== asset.size ||
    (await sha256File(archive)) !== asset.sha256
  ) {
    throw new Error(`Archive does not match the pinned size and SHA256: ${archive}`)
  }
  await mkdir(dirname(runtimeRoot), { recursive: true })
  const staging = await mkdtemp(join(dirname(runtimeRoot), '.code-server-extract-'))
  try {
    await extract({
      file: archive,
      cwd: staging,
      strict: true,
      preservePaths: false,
      filter(path, entry) {
        const clean = posix.normalize(path)
        if (!clean.startsWith(`${asset.archiveRoot}/`) && clean !== asset.archiveRoot) {
          throw new Error(`Unexpected archive member: ${path}`)
        }
        if (entry.type === 'SymbolicLink' || entry.type === 'Link') {
          const resolved = posix.normalize(posix.join(posix.dirname(clean), entry.linkpath))
          if (posix.isAbsolute(entry.linkpath) || !resolved.startsWith(`${asset.archiveRoot}/`)) {
            throw new Error(`Archive link escapes runtime: ${path}`)
          }
        }
        return true
      }
    })
    const extracted = join(staging, asset.archiveRoot)
    assertRuntimePayload(extracted, target)
    const fileSha256 = Object.fromEntries(
      await Promise.all(
        runtimeFiles(target).map(async (file) => [file, await sha256File(join(extracted, file))])
      )
    )
    const metadata = {
      name: runtimePin.name,
      version: runtimePin.version,
      codeVersion: runtimePin.codeVersion,
      target,
      asset: asset.asset,
      sha256: asset.sha256,
      sourceUrl: runtimePin.sourceUrl,
      license: runtimePin.license,
      licenseUrl: runtimePin.licenseUrl,
      fileSha256
    }
    await writeFile(join(extracted, metadataName), `${JSON.stringify(metadata, null, 2)}\n`, {
      flag: 'wx'
    })
    await rename(extracted, runtimeRoot)
  } finally {
    await rm(staging, { recursive: true, force: true })
  }
  console.log(
    JSON.stringify({
      status: 'installed',
      runtimeRoot,
      target,
      version: runtimePin.version,
      archive
    })
  )
}
