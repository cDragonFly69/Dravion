import type { CodexAppServerConnection } from '../../app-server/codex-app-server-connection-types'
import { readRecord } from '../../app-server/codex-item-field-readers'
import { CODEX_CONFIG_READ_TIMEOUT_MS } from '../launch/codex-configured-launch-defaults'

export async function codexConfiguredThreadProvider(
  connection: Pick<CodexAppServerConnection, 'request'>,
  cwd: string,
  httpProvider: string,
  timeoutMs: number | null | undefined
): Promise<string> {
  const configured = readRecord(
    await connection.request(
      'config/read',
      { cwd },
      {
        timeoutMs: Math.min(timeoutMs ?? CODEX_CONFIG_READ_TIMEOUT_MS, CODEX_CONFIG_READ_TIMEOUT_MS)
      }
    )
  )
  if (
    !configured.config ||
    typeof configured.config !== 'object' ||
    Array.isArray(configured.config)
  ) {
    throw new Error('Codex did not return its effective configuration. No message was sent.')
  }
  const provider = readRecord(configured.config).model_provider ?? 'openai'
  if (typeof provider !== 'string' || !provider) {
    throw new Error('Codex returned an invalid API provider. No message was sent.')
  }
  return provider === 'openai' ? httpProvider : provider
}
