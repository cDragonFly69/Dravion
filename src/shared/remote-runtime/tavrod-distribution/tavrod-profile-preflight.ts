// Build scripts load this file as raw .ts under Node, so it imports nothing but zod.
import { z } from 'zod'

export const TAVROD_PROFILE_PREFLIGHT_FLAG = '--tavrod-profile-state-preflight'
export const TAVROD_STARTUP_PREFLIGHT_FLAG = '--tavrod-startup-preflight'
export const TAVROD_PROFILE_PREFLIGHT_TIMEOUT_MS = 90_000
// Server startup follows the disposable native/SQLite probe on every bundled launch.
export const TAVROD_STARTUP_READINESS_TIMEOUT_MS = TAVROD_PROFILE_PREFLIGHT_TIMEOUT_MS + 90_000

export const TAVROD_PREFLIGHT_RUNTIMES = ['node', 'bun'] as const

/** The runtime the caller launched; the candidate must prove it ran under exactly this one. */
export type TavrodPreflightRuntimeIdentity = {
  runtime: (typeof TAVROD_PREFLIGHT_RUNTIMES)[number]
  runtimeVersion: string
}

export const tavrodProfilePreflightResponseSchema = z.object({
  type: z.literal('tavro_profile_state_ready'),
  nonce: z.string().uuid(),
  runtime: z.enum(TAVROD_PREFLIGHT_RUNTIMES),
  runtimeVersion: z.string().min(1),
  artifactVersion: z.string().regex(/^\d+\.\d+\.\d+\+[a-f0-9]{12}$/),
  sqliteVersion: z.string().min(1),
  revision: z.number().int().positive(),
  /** Daemon generations alive under the served data root, when asked; null when unverifiable. */
  liveDaemonProtocols: z.array(z.number().int().positive()).nullable().optional()
})

export type TavrodProfilePreflightResponse = z.infer<typeof tavrodProfilePreflightResponseSchema>

/** A fresh challenge prevents stale or unrelated output from admitting a candidate. */
export function parseTavrodProfilePreflight(
  output: string,
  nonce: string,
  expected: TavrodPreflightRuntimeIdentity,
  artifactVersion?: string
): TavrodProfilePreflightResponse {
  const response = tavrodProfilePreflightResponseSchema.parse(JSON.parse(output.trim()))
  if (
    response.nonce !== nonce ||
    response.runtime !== expected.runtime ||
    response.runtimeVersion !== expected.runtimeVersion ||
    (artifactVersion !== undefined && response.artifactVersion !== artifactVersion)
  ) {
    throw new Error('Profile preflight did not run under the expected candidate runtime')
  }
  return response
}
