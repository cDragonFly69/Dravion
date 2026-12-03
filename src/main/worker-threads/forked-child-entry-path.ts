import { existsSync } from 'node:fs'
import { access } from 'node:fs/promises'
import { join } from 'node:path'
import { getAppEnvironment, hasAppEnvironment } from '../../shared/app-lifecycle/app-environment'

function forkedChildEntryCandidates(
  entryFileName: string,
  appPath: string,
  isPackaged: boolean
): { adjacent: string | null; nested: string } {
  // Node mode bypasses asar integration; packaged entries must come from app.asar.unpacked.
  const usesAsarArchive = isPackaged && appPath.includes('app.asar')
  const basePath = usesAsarArchive ? appPath.replace('app.asar', 'app.asar.unpacked') : appPath
  // tavrod and dev builds place children beside the entry; only asar layouts nest them under out/main.
  return {
    adjacent: usesAsarArchive ? null : join(basePath, entryFileName),
    nested: join(basePath, 'out', 'main', entryFileName)
  }
}

/** Plain-Node entries import this module; the build guard rejects literal Electron requires. */
export function resolveForkedChildEntryPath(
  entryFileName: string,
  appPath: string,
  isPackaged: boolean,
  pathExists: (candidate: string) => boolean = existsSync
): string {
  const { adjacent, nested } = forkedChildEntryCandidates(entryFileName, appPath, isPackaged)
  return adjacent && pathExists(adjacent) ? adjacent : nested
}

export async function resolveForkedChildEntryPathAsync(
  entryFileName: string,
  appPath: string,
  isPackaged: boolean,
  accessPath: (candidate: string) => Promise<void> = access
): Promise<string> {
  const { adjacent, nested } = forkedChildEntryCandidates(entryFileName, appPath, isPackaged)
  if (!adjacent) {
    return nested
  }
  try {
    await accessPath(adjacent)
    return adjacent
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'code' in error &&
      (error.code === 'ENOENT' || error.code === 'ENOTDIR')
    ) {
      return nested
    }
    throw error
  }
}

/** For ELECTRON_RUN_AS_NODE, which exposes resourcesPath but no app root. */
export function resolveForkedChildEntryPathWithoutApp(
  entryFileName: string,
  cwd: string,
  resourcesPath: string | undefined,
  pathExists: (candidate: string) => boolean = existsSync
): string {
  if (resourcesPath) {
    const packagedEntry = join(resourcesPath, 'app.asar.unpacked', 'out', 'main', entryFileName)
    if (pathExists(packagedEntry)) {
      return packagedEntry
    }
  }
  return resolveForkedChildEntryPath(entryFileName, cwd, false, pathExists)
}

export function getForkedChildEntryPath(entryFileName: string): string {
  if (hasAppEnvironment()) {
    const app = getAppEnvironment()
    return resolveForkedChildEntryPath(entryFileName, app.getAppPath(), app.isPackaged())
  }
  return resolveForkedChildEntryPathWithoutApp(entryFileName, process.cwd(), process.resourcesPath)
}
