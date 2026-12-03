import type { SearchResult } from '../file-search/code-search-types'
import type { DirEntry } from '../file-listing/directory-entry'

export const CODE_WORKBENCH_CHANNEL = 'tavro-code-workbench-v1'
export const CODE_WORKBENCH_SCHEME = 'tavro-project'
export const CODE_WORKBENCH_REQUEST_TIMEOUT = 30_000
export const CODE_WORKBENCH_MAX_TEXT_LENGTH = 8 * 1024 * 1024
export const CODE_WORKBENCH_MAX_SEARCH_RESULTS = 2_000

export type WorkbenchProject = { name: string; dark: boolean }
export type WorkbenchChange = { path: string; kind: 'create' | 'update' | 'delete' }
export type WorkbenchTextSearch = {
  query: string
  caseSensitive?: boolean
  wholeWord?: boolean
  useRegex?: boolean
  includePattern?: string
  excludePattern?: string
  maxResults?: number
}

export type WorkbenchOperations = {
  stat: { args: { path: string }; result: { size: number; isDirectory: boolean; mtime: number } }
  readDirectory: { args: { path: string }; result: DirEntry[] }
  readFile: { args: { path: string }; result: { content: string; signature: string } }
  writeFile: {
    args: { path: string; content: string; signature: string }
    result: { signature: string }
  }
  searchText: { args: WorkbenchTextSearch; result: SearchResult }
  searchFiles: {
    args: { query: string; limit: number }
    result: { files: string[]; truncated: boolean }
  }
}

export type WorkbenchOperation = keyof WorkbenchOperations
export type WorkbenchRequest = {
  [K in WorkbenchOperation]: {
    type: 'request'
    id: number
    operation: K
    args: WorkbenchOperations[K]['args']
  }
}[WorkbenchOperation]

export type WorkbenchErrorCode = 'not-found' | 'conflict' | 'permission' | 'unavailable'
export type WorkbenchMessage =
  | { type: 'hello' }
  | { type: 'init'; project: WorkbenchProject }
  | { type: 'ready' }
  | { type: 'dirty'; count: number }
  | { type: 'error'; message: string }
  | { type: 'changes'; changes: WorkbenchChange[]; resync: boolean }
  | { type: 'openFile'; path: string }
  | { type: 'theme'; dark: boolean }
  | { type: 'refresh' }
  | { type: 'toggleSidebar' }
  | { type: 'openFolder' }
  | { type: 'cancel'; id: number }
  | { type: 'response'; id: number; result: unknown }
  | { type: 'failure'; id: number; error: { message: string; code: WorkbenchErrorCode } }
  | WorkbenchRequest

export type WorkbenchEnvelope = {
  channel: typeof CODE_WORKBENCH_CHANNEL
  session: string
  message: WorkbenchMessage
}

export function isWorkbenchEnvelope(value: unknown, session: string): value is WorkbenchEnvelope {
  if (!value || typeof value !== 'object') {
    return false
  }
  const record = value as Record<string, unknown>
  return (
    record.channel === CODE_WORKBENCH_CHANNEL &&
    record.session === session &&
    !!record.message &&
    typeof record.message === 'object' &&
    typeof (record.message as Record<string, unknown>).type === 'string'
  )
}

export function assertWorkbenchRelativePath(path: unknown): asserts path is string {
  if (
    typeof path !== 'string' ||
    path.includes('\0') ||
    path.includes('\\') ||
    path.startsWith('/') ||
    /^[A-Za-z]:/.test(path) ||
    path.split('/').some((segment) => segment === '..' || segment === '.')
  ) {
    throw new Error('Code mode only accepts paths inside the opened project.')
  }
}

export function isWorkbenchRequest(value: unknown): value is WorkbenchRequest {
  if (!value || typeof value !== 'object') {
    return false
  }
  const request = value as Record<string, unknown>
  if (
    request.type !== 'request' ||
    !Number.isSafeInteger(request.id) ||
    typeof request.id !== 'number' ||
    request.id < 1 ||
    !request.args ||
    typeof request.args !== 'object'
  ) {
    return false
  }
  const args = request.args as Record<string, unknown>
  switch (request.operation) {
    case 'stat':
    case 'readDirectory':
    case 'readFile':
      return typeof args.path === 'string'
    case 'writeFile':
      return (
        typeof args.path === 'string' &&
        typeof args.content === 'string' &&
        args.content.length <= CODE_WORKBENCH_MAX_TEXT_LENGTH &&
        typeof args.signature === 'string' &&
        /^[\da-f]+-[\da-f]+-[\da-f]+$/.test(args.signature)
      )
    case 'searchFiles':
      return (
        typeof args.query === 'string' &&
        args.query.length <= 4_096 &&
        typeof args.limit === 'number' &&
        Number.isSafeInteger(args.limit) &&
        args.limit > 0 &&
        args.limit <= CODE_WORKBENCH_MAX_SEARCH_RESULTS
      )
    case 'searchText':
      return (
        typeof args.query === 'string' &&
        args.query.length <= 4_096 &&
        ['caseSensitive', 'wholeWord', 'useRegex'].every(
          (key) => args[key] === undefined || typeof args[key] === 'boolean'
        ) &&
        ['includePattern', 'excludePattern'].every(
          (key) =>
            args[key] === undefined || (typeof args[key] === 'string' && args[key].length <= 4_096)
        ) &&
        (args.maxResults === undefined ||
          (typeof args.maxResults === 'number' &&
            Number.isSafeInteger(args.maxResults) &&
            args.maxResults > 0 &&
            args.maxResults <= CODE_WORKBENCH_MAX_SEARCH_RESULTS))
      )
    default:
      return false
  }
}
