import { createReadStream, readFileSync } from 'node:fs'
import { lstat } from 'node:fs/promises'
import { join } from 'node:path'
import {
  PLUGIN_MANIFEST_FILENAME,
  PLUGIN_MANIFEST_FILENAMES,
  selectPluginManifestFilename
} from '../../../shared/plugins/manifest/plugin-manifest-filenames'

// Bound startup/preview metadata reads independently of artifact payload sizes.
export const PLUGIN_MANIFEST_MAX_BYTES = 1024 * 1024

export async function readPluginManifestText(rootDir: string): Promise<string> {
  const metadata = new Map(
    await Promise.all(
      PLUGIN_MANIFEST_FILENAMES.map(async (name) => {
        try {
          return [name, await lstat(join(rootDir, name))] as const
        } catch (error) {
          if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
            return [name, null] as const
          }
          throw error
        }
      })
    )
  )
  for (const [name, file] of metadata) {
    if (file && !file.isFile()) throw new Error(`${name} is not a regular file`)
    if (file && file.size > PLUGIN_MANIFEST_MAX_BYTES) {
      throw new Error(`${name} exceeds ${PLUGIN_MANIFEST_MAX_BYTES} bytes`)
    }
  }
  const file = selectPluginManifestFilename(
    (name) => Boolean(metadata.get(name)),
    (name) => readFileSync(join(rootDir, name))
  )
  if (!file) throw new Error(`missing ${PLUGIN_MANIFEST_FILENAME}`)
  const chunks: Buffer[] = []
  let totalBytes = 0
  const stream = createReadStream(join(rootDir, file))
  for await (const chunk of stream) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    totalBytes += bytes.byteLength
    if (totalBytes > PLUGIN_MANIFEST_MAX_BYTES) {
      throw new Error(`${file} exceeds ${PLUGIN_MANIFEST_MAX_BYTES} bytes`)
    }
    chunks.push(bytes)
  }
  return Buffer.concat(chunks, totalBytes).toString('utf8')
}
