// The Tavro profile this tavrod opened at startup, which it serves for the process's life.

let served: string | null = null

export function recordTavrodServedProfile(profileId: string): void {
  served = profileId
}

/** Null before a profile opens: nothing is served yet. */
export function tavrodServedProfileId(): string | null {
  return served
}
