import { join } from 'node:path'
import { prepareTavrodSecretStore } from '../host-runtime/tavrod-host-adapters'
import { TAVRO_PROFILE_DATA_FILE_NAME } from '../../../shared/tavro-profiles/profile-state-storage-paths'

export async function prepareTavrodSecretStoreAndMigrate(userDataPath: string): Promise<void> {
  const { getSecretStore } = await import('../../../shared/secure-storage/secret-store')
  const { reportSecretProtectionGap } = await import('../../host/secret-protection-report')
  const { migratePlaintextCredentials, tavrodCredentialRoot } =
    await import('./tavrod-plaintext-credential-migration')
  // Keep sealing keys outside disposable TAVRO_USER_DATA roots.
  if (await prepareTavrodSecretStore(tavrodCredentialRoot(), userDataPath)) {
    await migratePlaintextCredentials(getSecretStore())
  }
  reportSecretProtectionGap({ dataFile: join(userDataPath, TAVRO_PROFILE_DATA_FILE_NAME) })
}
