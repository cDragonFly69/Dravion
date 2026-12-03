import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { profileStateJsonExportPaths } from '../../persistence/profile-state/legacy-json/profile-state-export-path'
import { hasProfileStateAuthorityMarker } from '../../persistence/profile-state/database/profile-state-authority-marker'
import { profileStateDatabaseBackups } from '../../persistence/profile-state/backup/profile-state-backup-path'
import { hasProfileStateDatabaseFiles } from '../../persistence/profile-state/database/profile-state-storage-classification'
import {
  getLegacyTavroProfileDataFile,
  getTavroProfileDataFile,
  LEGACY_TAVRO_PROFILE_DATA_FILE_NAME,
  TAVRO_PROFILE_DATA_FILE_NAME
} from '../../../shared/tavro-profiles/profile-state-storage-paths'
import { hasStateBackup } from '../../persistence/profile-state/legacy-json/profile-state-legacy-backup-path'

// Keep the pre-ready graph small; this stable ID mirrors DEFAULT_LOCAL_TAVRO_PROFILE_ID.
const DEFAULT_LOCAL_PROFILE_ID = 'local-default'

/** `null` means malformed index; `undefined` means a pre-profile legacy install. */
export function readActiveProfileId(userDataPath: string): string | null | undefined {
  const indexPath = join(userDataPath, 'tavro-profile-index.json')
  const candidates = [indexPath, `${indexPath}.bak`].filter(existsSync)
  if (candidates.length === 0) {
    return undefined
  }
  for (const candidate of candidates) {
    try {
      const parsed: unknown = JSON.parse(readFileSync(candidate, 'utf-8'))
      if (!isRecord(parsed) || typeof parsed.activeProfileId !== 'string') {
        continue
      }
      if (
        /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(parsed.activeProfileId) &&
        Array.isArray(parsed.profiles) &&
        parsed.profiles.some(
          (profile) => isRecord(profile) && profile.id === parsed.activeProfileId
        )
      ) {
        return parsed.activeProfileId
      }
    } catch {
      // A torn primary can still have a valid recovery index.
    }
  }
  return null
}

/** Read JSON only when no profile database is present; pre-ready cannot open SQLite safely. */
export function readPersistedHttp1CompatibilityMode(userDataPath: string): boolean {
  const activeProfileId = readActiveProfileId(userDataPath)
  if (activeProfileId === null) {
    return false
  }

  const profileDataFile =
    activeProfileId === undefined
      ? undefined
      : getTavroProfileDataFile(activeProfileId, userDataPath)
  const legacyProfileDataFile =
    activeProfileId === undefined
      ? undefined
      : getLegacyTavroProfileDataFile(activeProfileId, userDataPath)
  const profileDatabaseFile =
    activeProfileId === undefined
      ? undefined
      : join(userDataPath, 'profiles', activeProfileId, 'profile-state.db')
  // SQLite is authoritative once present; a missing marker therefore fails closed.
  if (profileDatabaseFile !== undefined && hasProfileStateDatabaseFiles(profileDatabaseFile)) {
    return false
  }

  if (
    activeProfileId !== undefined &&
    activeProfileId !== DEFAULT_LOCAL_PROFILE_ID &&
    (
      profileDataFile === undefined ||
      (!existsSync(profileDataFile) &&
        (legacyProfileDataFile === undefined || !existsSync(legacyProfileDataFile)))
    )
  ) {
    // Unseeded non-default profiles use defaults; install-level JSON belongs to another profile.
    return false
  }
  const rootDataFile = join(userDataPath, TAVRO_PROFILE_DATA_FILE_NAME)
  const legacyRootDataFile = join(userDataPath, LEGACY_TAVRO_PROFILE_DATA_FILE_NAME)
  const currentDataFile = profileDataFile ?? rootDataFile
  const legacyDataFile = legacyProfileDataFile ?? legacyRootDataFile
  if (existsSync(currentDataFile) && existsSync(legacyDataFile)) {
    if (!readFileSync(currentDataFile).equals(readFileSync(legacyDataFile))) {
      return false
    }
  }
  const dataFile = existsSync(currentDataFile) ? currentDataFile : legacyDataFile
  // Lost SQLite authority must not revive stale JSON in the pre-ready path.
  try {
    if (
      hasProfileStateAuthorityMarker(
        profileDatabaseFile ?? join(dirname(dataFile), 'profile-state.db')
      ) ||
      profileStateJsonExportPaths(dataFile).length > 0 ||
      profileStateJsonExportPaths(legacyDataFile).length > 0 ||
      hasStateBackup(dataFile) ||
      hasStateBackup(legacyDataFile) ||
      profileStateDatabaseBackups(
        profileDatabaseFile ?? join(dirname(dataFile), 'profile-state.db')
      ).length > 0
    ) {
      return false
    }
  } catch {
    return false
  }
  if (!existsSync(dataFile)) {
    return false
  }

  try {
    const parsed: unknown = JSON.parse(readFileSync(dataFile, 'utf-8'))
    if (!isRecord(parsed) || !isRecord(parsed.settings)) {
      return false
    }
    return parsed.settings.electronHttp1CompatibilityMode === true
  } catch {
    return false
  }
}

/** Refuse pre-ready settings when evidence of a missing SQLite authority remains. */
export function hasMissingProfileStateDatabaseWithRetainedAuthority(
  userDataPath: string,
  profileId: string
): boolean {
  const profileDirectory = join(userDataPath, 'profiles', profileId)
  const databaseFile = join(profileDirectory, 'profile-state.db')
  if (hasProfileStateDatabaseFiles(databaseFile)) {
    return false
  }
  const dataFile = getTavroProfileDataFile(profileId, userDataPath)
  const legacyDataFile = getLegacyTavroProfileDataFile(profileId, userDataPath)
  try {
    return (
      hasProfileStateAuthorityMarker(databaseFile) ||
      profileStateJsonExportPaths(dataFile).length > 0 ||
      profileStateJsonExportPaths(legacyDataFile).length > 0 ||
      hasStateBackup(dataFile) ||
      hasStateBackup(legacyDataFile) ||
      profileStateDatabaseBackups(databaseFile).length > 0
    )
  } catch {
    return true
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
