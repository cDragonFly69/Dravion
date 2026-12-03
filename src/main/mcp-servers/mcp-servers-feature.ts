// The one switch for MCP servers in Tavro: off until the feature ships. `TAVRO_MCP_SERVERS=1` turns it
// on for a dev build, tavrod or `tavro serve`; read on every call so the host's own env decides.
import { McpServersError } from './mcp-servers-error'

export function isMcpServersFeatureEnabled(): boolean {
  return process.env.TAVRO_MCP_SERVERS === '1'
}

export function assertMcpServersFeatureEnabled(): void {
  if (!isMcpServersFeatureEnabled()) {
    throw new McpServersError('mcp_servers_off', 'MCP servers aren’t turned on for this host.')
  }
}
