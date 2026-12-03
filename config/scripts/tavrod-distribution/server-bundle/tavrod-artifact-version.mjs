import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  TAVROD_VERSION,
  tavrodArtifactFilenames
} from '../../../../src/shared/remote-runtime/tavrod-distribution/tavrod-artifacts.ts'
import { readTavrodMobileWebAssetFilenames } from './tavrod-mobile-web-bundle.mjs'

/** The runtime enters through `.runtime-node`'s executableSha256 string, never its bytes (design D2). */
export function computeTavrodFullVersion(artifactDir, { target, agentBrowserFilename }) {
  const hash = createHash('sha256')
  for (const filename of tavrodArtifactFilenames(
    target,
    readTavrodMobileWebAssetFilenames(artifactDir)
  )) {
    const artifactPath = join(artifactDir, filename)
    if (!existsSync(artifactPath)) {
      throw new Error(
        `tavrod declares ${filename} in TAVROD_ARTIFACTS but never emitted it. Add the build ` +
          'step, or drop it from src/shared/remote-runtime/tavrod-distribution/tavrod-artifacts.ts.'
      )
    }
    hash.update(readFileSync(artifactPath))
  }
  if (agentBrowserFilename && existsSync(join(artifactDir, agentBrowserFilename))) {
    hash.update(readFileSync(join(artifactDir, agentBrowserFilename)))
  }
  return `${TAVROD_VERSION}+${hash.digest('hex').slice(0, 12)}`
}
