import { homedir } from 'node:os'
import { join } from 'node:path'

// Parallel Tavro instances must share one user-wide script path.
export function getSharedManagedScriptPath(scriptFileName: string): string {
  return join(homedir(), '.tavro', 'agent-hooks', scriptFileName)
}
