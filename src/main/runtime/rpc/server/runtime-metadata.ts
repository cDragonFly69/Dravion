import { existsSync, readFileSync, rmSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import {
  getLegacyRuntimeMetadataPaths,
  getRuntimeMetadataPath,
  type RuntimeMetadata
} from '../../../../shared/remote-runtime/bootstrap/runtime-bootstrap'
import { writeSecureJsonFile } from '../../../../shared/secure-storage/secure-file'

export function writeRuntimeMetadata(userDataPath: string, metadata: RuntimeMetadata): void {
  const metadataPath = getRuntimeMetadataPath(userDataPath)
  writeSecureJsonFile(metadataPath, metadata)
  for (const legacyPath of getLegacyRuntimeMetadataPaths(userDataPath)) {
    writeSecureJsonFile(legacyPath, metadata)
  }
}

export function readRuntimeMetadata(userDataPath: string): RuntimeMetadata | null {
  const metadataPath = getRuntimeMetadataPath(userDataPath)
  for (const candidate of [metadataPath, ...getLegacyRuntimeMetadataPaths(userDataPath)]) {
    if (existsSync(candidate)) {
      return JSON.parse(readFileSync(candidate, 'utf-8')) as RuntimeMetadata
    }
  }
  return null
}

/** Off-thread twin of {@link readRuntimeMetadata} for pollers; a missing file is not an error. */
export async function readRuntimeMetadataAsync(
  userDataPath: string
): Promise<RuntimeMetadata | null> {
  let raw: string | undefined
  try {
    let missingError: unknown
    for (const candidate of [
      getRuntimeMetadataPath(userDataPath),
      ...getLegacyRuntimeMetadataPaths(userDataPath)
    ]) {
      try {
        raw = await readFile(candidate, 'utf-8')
        break
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
          throw error
        }
        missingError = error
      }
    }
    if (raw === undefined) {
      throw missingError
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return null
    }
    throw error
  }
  return JSON.parse(raw) as RuntimeMetadata
}

export function clearRuntimeMetadata(userDataPath: string): void {
  rmSync(getRuntimeMetadataPath(userDataPath), { force: true })
  for (const legacyPath of getLegacyRuntimeMetadataPaths(userDataPath)) {
    rmSync(legacyPath, { force: true })
  }
}

/** Clear only matching startup pid/runtimeId so old-process teardown cannot erase updater handoff metadata.
 * Capture both synchronously before shutdown awaits; teardown globals may already describe a replacement. */
export function clearRuntimeMetadataIfOwned(
  userDataPath: string,
  ownedPid: number,
  ownedRuntimeId: string
): void {
  for (const candidate of [
    getRuntimeMetadataPath(userDataPath),
    ...getLegacyRuntimeMetadataPaths(userDataPath)
  ]) {
    if (!existsSync(candidate)) continue
    const metadata = JSON.parse(readFileSync(candidate, 'utf-8')) as RuntimeMetadata
    if (metadata.pid === ownedPid && metadata.runtimeId === ownedRuntimeId) {
      rmSync(candidate, { force: true })
    }
  }
}
