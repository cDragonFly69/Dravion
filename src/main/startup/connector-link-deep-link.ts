// tavro://<linear|github>/link?t=<result>: a connect trip's "Open Tavro", read in main. Kept out of
// src/shared because it checks the result against the cloud contract, which the CLI build cannot reach.
import { CONNECTOR_CONNECT_CODE_PATTERN } from '../../../cloud/packages/connector-contract/src/connect-messages'
import type { ConnectorLinkDeepLink, ConnectorLinkSource } from '../../shared/bot-deep-link'
import { CONNECTOR_CONNECT_SOURCES } from '../../shared/connectors/connector-cloud-contract'
import { isProductProtocolUrl, PRODUCT_PROTOCOL_SCHEME } from '../../shared/product/product-protocol'

function isConnectorLinkSource(value: string): value is ConnectorLinkSource {
  return CONNECTOR_CONNECT_SOURCES.some((source) => source === value)
}

export function parseConnectorLinkDeepLink(value: string): ConnectorLinkDeepLink | null {
  let url: URL
  try {
    url = new URL(value.trim())
  } catch {
    return null
  }
  const source = url.host
  if (
    !isProductProtocolUrl(url.toString()) ||
    !isConnectorLinkSource(source) ||
    !/^\/link\/?$/.test(url.pathname)
  ) {
    return null
  }
  const token = url.searchParams.get('t')
  return token !== null && CONNECTOR_CONNECT_CODE_PATTERN.test(token) ? { source, token } : null
}

export function formatConnectorLinkDeepLink({ source, token }: ConnectorLinkDeepLink): string {
  return `${PRODUCT_PROTOCOL_SCHEME}://${source}/link?t=${encodeURIComponent(token)}`
}
