import { join } from 'node:path'
import { hashTavrodLauncher } from '../../../shared/remote-runtime/tavrod-distribution/tavrod-build-identity'
import { TAVROD_LAUNCHER_FILENAME } from '../../../shared/remote-runtime/tavrod-distribution/tavrod-artifacts'

export function computeLocalTavrodBuildHash(localTavrodDir: string): string {
  return hashTavrodLauncher(join(localTavrodDir, TAVROD_LAUNCHER_FILENAME))
}
