export type VerifiedArchive = { url: string; size: number; sha256: string }
export function downloadVerifiedArchive(
  asset: VerifiedArchive,
  destination: string,
  options?: {
    concurrency?: number
    chunkBytes?: number
    signal?: AbortSignal
    fetcher?: typeof fetch
    onProgress?: (received: number, total: number) => void
  }
): Promise<string>
