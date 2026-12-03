import { downloadVerifiedArchive } from '../../src/main/network/verified-archive-download.mjs'

export function downloadRuntimeArchive(asset, destination, concurrency = 8) {
  return downloadVerifiedArchive(asset, destination, {
    concurrency,
    onProgress: (received, total) =>
      console.log(`code-server archive: ${received}/${total} bytes received`)
  })
}
