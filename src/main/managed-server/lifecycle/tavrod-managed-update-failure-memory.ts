// Remember failures only for this session so restarting retries once.
export type TavrodUpdateFailureHost = { kind: 'ssh' | 'wsl'; id: string }

export type TavrodUpdateFailure = { code: string; reason: string }

const failedThisLaunch = new Map<string, TavrodUpdateFailure>()

function key(host: TavrodUpdateFailureHost): string {
  return `${host.kind}:${host.id}`
}

export function recordTavrodUpdateFailedThisLaunch(
  host: TavrodUpdateFailureHost,
  failure: TavrodUpdateFailure
): void {
  failedThisLaunch.set(key(host), failure)
}

export function tavrodUpdateFailureThisLaunch(
  host: TavrodUpdateFailureHost
): TavrodUpdateFailure | null {
  return failedThisLaunch.get(key(host)) ?? null
}

export function tavrodUpdateFailedThisLaunch(host: TavrodUpdateFailureHost): boolean {
  return failedThisLaunch.has(key(host))
}

export function clearTavrodUpdateFailedThisLaunch(host: TavrodUpdateFailureHost): void {
  failedThisLaunch.delete(key(host))
}
