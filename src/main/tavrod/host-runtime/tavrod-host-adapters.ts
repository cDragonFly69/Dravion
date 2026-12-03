import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'
import { TAVROD_CLI_PACKAGE_FILENAME } from '../../../shared/remote-runtime/tavrod-distribution/tavrod-artifacts'
import {
  setAppEnvironment,
  type AppEnvironment
} from '../../../shared/app-lifecycle/app-environment'
import { createNodeServiceEnvironment } from '../../backend/node-service-environment'
import { setSecretStore } from '../../../shared/secure-storage/secret-store'
import { resolveTavrodInstallRoot, resolveTavrodPath } from './tavrod-app-paths'
import { getTavrodCliLauncherPath } from '../serve-startup/tavrod-cli-launcher'
import { createTavrodSecretStore, type TavrodSecretStore } from '../credentials/tavrod-secret-store'
import { setSpeechServiceFactories } from '../../speech/speech-runtime-service'
import { tavrodSpeechServiceFactories } from './tavrod-speech-services'

let quitRegisteredHandlers = (): void => {}

export function runTavrodQuitHandlers(): void {
  quitRegisteredHandlers()
}

function createNodeAppEnvironment(): AppEnvironment {
  const host = createNodeServiceEnvironment({
    getPath: resolveTavrodPath,
    getAppPath: () => resolveTavrodInstallRoot(),
    getVersion: () => process.env.TAVRO_VERSION ?? '0.0.0-tavrod',
    isPackaged: () => true,
    getCliLauncherPath: getTavrodCliLauncherPath
  })
  quitRegisteredHandlers = host.runQuitHandlers
  return host.environment
}

let tavrodSecretStore: TavrodSecretStore | null = null

export async function prepareTavrodSecretStore(
  keyDir: string,
  userDataPath: string
): Promise<boolean> {
  if (!tavrodSecretStore) {
    throw new Error('tavrod_secret_store_not_installed — call installTavrodHostAdapters() first')
  }
  return tavrodSecretStore.prepare({ keyDir, userDataPath })
}

/** Stamp the bundle’s own release so inherited desktop versions cannot misidentify this server. */
export function stampTavrodAppVersion(installRoot: () => string = resolveTavrodInstallRoot): void {
  let version: unknown
  try {
    const path = join(installRoot(), ...TAVROD_CLI_PACKAGE_FILENAME.split('/'))
    const parsed: unknown = JSON.parse(readFileSync(path, 'utf8'))
    version = parsed && typeof parsed === 'object' && 'version' in parsed ? parsed.version : null
  } catch {
    return
  }
  if (typeof version === 'string' && version.length > 0) {
    process.env.TAVRO_APP_VERSION = version
  }
}

export function installTavrodHostAdapters(): void {
  stampTavrodAppVersion()
  setAppEnvironment(createNodeAppEnvironment())
  tavrodSecretStore = createTavrodSecretStore()
  setSecretStore(tavrodSecretStore)
  setSpeechServiceFactories(tavrodSpeechServiceFactories)
}
