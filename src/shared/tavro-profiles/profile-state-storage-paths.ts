import { join } from 'node:path'

export const PROFILE_STATE_DATABASE_FILE_NAME = 'profile-state.db'
export const TAVRO_PROFILE_DATA_FILE_NAME = 'tavro-data.json'
export const LEGACY_TAVRO_PROFILE_DATA_FILE_NAME = 'orca-data.json'

export function getTavroRootProfileDataFile(userDataPath: string): string {
  return join(userDataPath, TAVRO_PROFILE_DATA_FILE_NAME)
}

export function getLegacyTavroRootProfileDataFile(userDataPath: string): string {
  return join(userDataPath, LEGACY_TAVRO_PROFILE_DATA_FILE_NAME)
}

export function profileStateDatabaseFile(profileDirectory: string): string {
  return join(profileDirectory, PROFILE_STATE_DATABASE_FILE_NAME)
}

export function getTavroProfileDataFile(profileId: string, userDataPath: string): string {
  return join(userDataPath, 'profiles', profileId, TAVRO_PROFILE_DATA_FILE_NAME)
}

export function getLegacyTavroProfileDataFile(profileId: string, userDataPath: string): string {
  return join(userDataPath, 'profiles', profileId, LEGACY_TAVRO_PROFILE_DATA_FILE_NAME)
}

export function getTavroProfileStateDatabaseFile(profileId: string, userDataPath: string): string {
  return profileStateDatabaseFile(join(userDataPath, 'profiles', profileId))
}
