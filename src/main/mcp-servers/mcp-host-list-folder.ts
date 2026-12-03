import { join } from 'node:path'
import { getProfileUserDataPath } from '../tavro-profiles/profile-storage-paths'

/** `<userData>/mcp-servers`; the host's MCP list is `.tavro/bot-tools.json` inside, as in a bot's home. */
export const mcpHostListFolder = (): string => join(getProfileUserDataPath(), 'mcp-servers')
