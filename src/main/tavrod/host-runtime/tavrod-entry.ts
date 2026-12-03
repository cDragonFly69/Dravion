import process from 'node:process'
import { startBackendCore } from '../../backend/core-runtime'
import { resolveUserDataPath } from './tavrod-app-paths'
import { prepareTavrodCliLauncher } from '../serve-startup/tavrod-cli-launcher'
import { installTavrodHostAdapters, runTavrodQuitHandlers } from './tavrod-host-adapters'
import { prepareTavrodSecretStoreAndMigrate } from '../credentials/tavrod-secret-store-startup'
import type { TavrodHandle, TavrodOptions } from '../serve-startup/tavrod-start-contract'
import { stampRuntimeSourceEnv } from '../../../shared/remote-runtime/host-catalog/runtime-source-env'
import { TAVRO_SERVE_SUPERVISED_ENV } from '../../../shared/remote-runtime/serve-supervisor/serve-supervised-terminal-durability'

/** Resolve after transport readiness publishes the desktop-compatible serve payload. */
export async function startTavrod(options: TavrodOptions = {}): Promise<TavrodHandle> {
  installTavrodHostAdapters()
  // Inherited terminal identity must not fence tavrod’s CLI children to the launching desktop.
  stampRuntimeSourceEnv(process.env, null)
  const userDataPath = resolveUserDataPath()
  // Override inherited data roots so CLI-shared Codex homes resolve on this host.
  process.env.TAVRO_USER_DATA_PATH = userDataPath
  return startBackendCore({
    userDataPath,
    supervised: process.env[TAVRO_SERVE_SUPERVISED_ENV] === '1',
    options,
    prepareCliLauncher: prepareTavrodCliLauncher,
    prepareSecrets: prepareTavrodSecretStoreAndMigrate,
    runQuitHandlers: runTavrodQuitHandlers
  })
}
