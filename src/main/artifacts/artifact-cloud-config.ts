import deployment from '../../shared/product/tavro-cloud.json'
import { tavroCloudOrigin } from '../../shared/product/tavro-cloud-origin'
import { isPackagedTavroBuild } from '../tavro-profiles/cloud-auth/profile-cloud-auth-config'

export function resolveArtifactCloudApiUrl(
  override?: string,
  env: NodeJS.ProcessEnv = process.env,
  packaged = isPackagedTavroBuild(),
  build = deployment
): string {
  const configured = (packaged ? undefined : env.TAVRO_ARTIFACTS_API_URL) ?? build.sharingOrigin
  const origin = tavroCloudOrigin(configured, !packaged)
  if (!override?.trim()) {
    if (!origin) {
      throw new Error('Tavro sharing is not configured for this build.')
    }
    return origin
  }
  const requested = tavroCloudOrigin(override, !packaged)
  if (
    requested &&
    (requested === origin ||
      (!packaged && ['127.0.0.1', 'localhost', '[::1]'].includes(new URL(requested).hostname)))
  ) {
    return requested
  }
  throw new Error('Artifact API URLs must match the configured Tavro sharing origin.')
}

export function allowsArtifactCloudAuthOverride(
  env: NodeJS.ProcessEnv = process.env,
  packaged = isPackagedTavroBuild()
): boolean {
  return env.NODE_ENV !== 'production' && !packaged
}
