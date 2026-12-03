import deployment from '../../shared/product/tavro-cloud.json'
import { tavroCloudOrigin } from '../../shared/product/tavro-cloud-origin'

export function resolveConnectorOrigin(env: NodeJS.ProcessEnv, packaged: boolean): string | null {
  return tavroCloudOrigin(
    (packaged ? undefined : env.TAVRO_CONNECTOR_URL) ?? deployment.connectorOrigin,
    !packaged
  )
}
