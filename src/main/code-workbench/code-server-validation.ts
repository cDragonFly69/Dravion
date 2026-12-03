import { realpath, stat } from 'node:fs/promises'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import type {
  CodeServerCommand,
  CodeServerOpenRequest
} from '../../shared/code-workbench/code-server-api'
import { assertWorkbenchRelativePath } from '../../shared/code-workbench/workbench-protocol'
import { worktreeIdsEqual } from '../../shared/worktree/id'

export type CodeWorkspaceTarget = {
  worktree: { id: string; path: string; hostId?: string }
  executionHostId: string
}

export function isCodeServerRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function record(value: unknown): Record<string, unknown> {
  if (!isCodeServerRecord(value)) {
    throw new Error('Invalid Code workspace request.')
  }
  return value
}

export function codeSessionId(value: unknown): string {
  if (typeof value !== 'string' || !/^[\w-]{1,128}$/.test(value)) {
    throw new Error('Invalid Code session identity.')
  }
  return value
}

export function parseCodeServerOpenRequest(value: unknown): CodeServerOpenRequest {
  const input = record(value)
  if (
    typeof input.worktreeId !== 'string' ||
    !input.worktreeId ||
    input.worktreeId.length > 8_192 ||
    input.worktreeId.includes('\0') ||
    typeof input.root !== 'string' ||
    !isAbsolute(input.root) ||
    input.root.includes('\0') ||
    input.root.length > 8_192 ||
    input.executionHostId !== 'local' ||
    typeof input.dark !== 'boolean'
  ) {
    throw new Error('Code server requires a registered workspace on this computer.')
  }
  return {
    sessionId: codeSessionId(input.sessionId),
    worktreeId: input.worktreeId,
    root: input.root,
    executionHostId: 'local',
    dark: input.dark
  }
}

export function pathInsideCodeWorkspace(root: string, candidate: string): boolean {
  const path = relative(root, candidate)
  return path === '' || (!isAbsolute(path) && path !== '..' && !path.startsWith(`..${sep}`))
}

export async function authorizeCodeServerWorkspace(
  input: CodeServerOpenRequest,
  resolveTarget: (selector: string) => Promise<CodeWorkspaceTarget>
): Promise<CodeServerOpenRequest> {
  const target = await resolveTarget(`id:${input.worktreeId}`)
  if (
    target.executionHostId !== 'local' ||
    (target.worktree.hostId && target.worktree.hostId !== 'local') ||
    !worktreeIdsEqual(target.worktree.id, input.worktreeId) ||
    !pathInsideCodeWorkspace(resolve(target.worktree.path), resolve(input.root))
  ) {
    throw new Error('The Code workspace no longer belongs to this computer.')
  }
  const [catalogRoot, root] = await Promise.all([
    realpath(target.worktree.path),
    realpath(input.root)
  ])
  if (!pathInsideCodeWorkspace(catalogRoot, root) || !(await stat(root)).isDirectory()) {
    throw new Error('The Code folder is outside its registered workspace.')
  }
  return { ...input, root }
}

export function parseCodeServerCommand(value: unknown): CodeServerCommand {
  const input = record(value)
  switch (input.kind) {
    case 'toggleSidebar':
    case 'showConversations':
    case 'refresh':
    case 'selectTheme':
    case 'browseThemeExtensions':
    case 'saveAll':
    case 'settleAutoSave':
    case 'assertClean':
      return { kind: input.kind }
    case 'openFile':
      assertWorkbenchRelativePath(input.path)
      if (input.path && input.path.length <= 8_192) {
        return { kind: 'openFile', path: input.path }
      }
  }
  throw new Error('Invalid Code workspace command.')
}

export function isCodeWorkspaceNavigation(url: string, origin: string, root: string): boolean {
  try {
    const next = new URL(url)
    return (
      next.origin === origin &&
      next.pathname === '/' &&
      next.searchParams.getAll('folder').length === 1 &&
      next.searchParams.get('folder') === root &&
      !next.searchParams.has('workspace')
    )
  } catch {
    return false
  }
}
