import { basename } from 'node:path'
import { RuntimeClientError } from '../../runtime/connection/types'

export function resolveCompatibilityCliCommand(): 'tavro' | 'tavro-ide' | 'tavro-dev' {
  const configured = process.env.TAVRO_CLI_COMMAND
  if (configured === 'tavro' || configured === 'tavro-ide' || configured === 'tavro-dev') {
    return configured
  }
  return process.platform === 'linux' ? 'tavro-ide' : 'tavro'
}

export function resolvePackagedWindowsCompatibilityCommand(): 'tavro' | 'tavro-ide' | undefined {
  if (process.env.TAVRO_WINDOWS_PACKAGED_CLI_LAUNCHER !== '1') {
    return undefined
  }
  const command = process.env.TAVRO_CLI_COMMAND
  if (command === 'tavro' || command === 'tavro-ide') {
    return command
  }
  throw new RuntimeClientError(
    'invalid_argument',
    'The packaged Tavro launcher did not provide a valid resume command. No question was created.'
  )
}

export async function flushOrchestrationStdout(): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    process.stdout.write('', (error) => {
      if (error) {
        reject(error)
      } else {
        resolve()
      }
    })
  })
}

export function isDevCliInvocation(): boolean {
  return (
    process.env.TAVRO_DEV_CLI_INVOCATION === '1' ||
    (process.env.TAVRO_USER_DATA_PATH?.includes('tavro-dev') ?? false)
  )
}

// Linux desktop installs the app CLI as `tavro-ide` (GNOME's screen reader owns `tavro`), while
// Tavro terminals advertise their shim via TAVRO_CLI_COMMAND, dev launchers are `tavro-dev`, and
// SSH/headless Node CLIs stay `tavro`.
export function resolveInvokedCliCommand(): string {
  if (process.platform !== 'linux') {
    return 'tavro'
  }
  const configured = process.env.TAVRO_CLI_COMMAND?.trim()
  if (configured) {
    return basename(configured)
  }
  if (isDevCliInvocation()) {
    return 'tavro-dev'
  }
  return process.env.ELECTRON_RUN_AS_NODE === '1' ? 'tavro-ide' : 'tavro'
}
