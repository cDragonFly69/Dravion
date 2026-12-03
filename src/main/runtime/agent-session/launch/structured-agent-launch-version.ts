import { createHash } from 'node:crypto'
import { realpath, stat } from 'node:fs/promises'
import { isAbsolute, resolve } from 'node:path'
import { BoundedMap } from '../../../../shared/collections/bounded-map'
import { InFlightPromiseDedupe } from '../../../../shared/concurrency/in-flight-promise-dedupe'
import { fileStatSignature } from '../../../filesystem/file-stat-signature'
import {
  readAgentCliVersion,
  type AgentCliVersionInput,
  type AgentCliVersionReader
} from '../../../agent-launch/preflight/agent-cli-version-probe'
import { atRestCommandContextRevision } from '../../../native-chat/agent-session-wire/options/at-rest-command-context'
import {
  hostShellEnvironmentRevision,
  structuredAgentEnvironmentIdentity
} from '../environment/structured-agent-shell-environment'

const RECENT_VERSION_MS = 5_000
const MAX_RECENT_VERSIONS = 32

function launchRevision(): string {
  return `${atRestCommandContextRevision()}:${hostShellEnvironmentRevision()}`
}

async function executableStamp(path: string): Promise<readonly string[] | null> {
  try {
    const target = await realpath(path)
    const info = await stat(target, { bigint: true })
    return info.isFile() ? [target, fileStatSignature(info)] : null
  } catch {
    // Unproven file identity bypasses reuse; the normal probe still reports launch failures.
    return null
  }
}

async function launchVersionKey(
  input: AgentCliVersionInput,
  revision: string
): Promise<string | null> {
  const binary = await executableStamp(input.program)
  if (!binary) {
    return null
  }
  const prefixFiles = await Promise.all(
    (input.prefixArgs ?? []).map(async (arg) =>
      arg.startsWith('-') ? null : executableStamp(resolve(input.cwd!, arg))
    )
  )
  return createHash('sha256')
    .update(
      JSON.stringify([
        revision,
        input.program,
        binary,
        input.cwd,
        input.prefixArgs,
        prefixFiles,
        structuredAgentEnvironmentIdentity(input.env!)
      ])
    )
    .digest('hex')
}

/** One host's adjacent admission checks share successful evidence, never cancellation or failures. */
export function createStructuredLaunchVersionReader(
  read: AgentCliVersionReader = readAgentCliVersion
): AgentCliVersionReader {
  const known = new BoundedMap<string, { version: string; expiresAt: number }>({
    maxEntries: MAX_RECENT_VERSIONS
  })
  const probing = new InFlightPromiseDedupe<Awaited<ReturnType<AgentCliVersionReader>>>(
    0,
    MAX_RECENT_VERSIONS
  )
  return async (input) => {
    if (
      input.operation ||
      input.timeoutMs !== undefined ||
      !input.env ||
      !input.cwd ||
      !isAbsolute(input.program)
    ) {
      return read(input)
    }
    const launch = {
      ...input,
      cwd: resolve(input.cwd),
      env: { ...input.env },
      prefixArgs: [...(input.prefixArgs ?? [])]
    }
    const revision = launchRevision()
    const key = await launchVersionKey(launch, revision)
    if (key === null) {
      return read(launch)
    }
    const cached = known.get(key)
    if (cached && cached.expiresAt > Date.now()) {
      return { version: cached.version }
    }
    known.delete(key)
    return probing.run(key, async () => {
      const result = await read(launch)
      if (
        result.version !== null &&
        revision === launchRevision() &&
        key === (await launchVersionKey(launch, revision))
      ) {
        known.set(key, { version: result.version, expiresAt: Date.now() + RECENT_VERSION_MS })
      }
      return result
    })
  }
}
