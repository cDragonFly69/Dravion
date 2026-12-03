import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { inspectChildWorktreeMerge, mergeChildWorktreeIntoParent } from './child-worktree-merge'
import { detectConflictOperation } from './git-conflict-operation'

const tempDirs: string[] = []

function git(cwd: string, ...args: string[]): string {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 'Tavro Test',
      GIT_AUTHOR_EMAIL: 'test@tavro.local',
      GIT_COMMITTER_NAME: 'Tavro Test',
      GIT_COMMITTER_EMAIL: 'test@tavro.local'
    }
  }).trim()
}

function createParentAndChildWorktrees(): {
  rootDir: string
  parentPath: string
  childPath: string
} {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tavro-child-merge-'))
  tempDirs.push(rootDir)
  const parentPath = path.join(rootDir, 'parent')
  const childPath = path.join(rootDir, 'child')
  fs.mkdirSync(parentPath)
  git(parentPath, 'init', '-b', 'feat/parent')
  fs.writeFileSync(path.join(parentPath, 'shared.txt'), 'line 1\n', 'utf8')
  git(parentPath, 'add', 'shared.txt')
  git(parentPath, 'commit', '-m', 'initial commit')
  git(parentPath, 'worktree', 'add', '-b', 'feat/child', childPath, 'feat/parent')
  return { rootDir, parentPath, childPath }
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir) {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  }
})

describe('child-worktree-merge real Git invariants', () => {
  it('fast-forward merges clean child commits into parent worktree', async () => {
    const { parentPath, childPath } = createParentAndChildWorktrees()
    fs.writeFileSync(path.join(childPath, 'feature.txt'), 'solution A\n', 'utf8')
    git(childPath, 'add', 'feature.txt')
    git(childPath, 'commit', '-m', 'add solution A')

    const preflight = await inspectChildWorktreeMerge({
      parentWorktreePath: parentPath,
      childWorktreePath: childPath
    })
    expect(preflight.ok).toBe(true)
    expect(preflight.commitsAhead).toBe(1)
    expect(preflight.childBranch).toBe('feat/child')
    expect(preflight.parentBranch).toBe('feat/parent')

    const result = await mergeChildWorktreeIntoParent({
      parentWorktreePath: parentPath,
      childWorktreePath: childPath,
      strategy: 'ff-only'
    })
    expect(result.ok).toBe(true)
    expect(fs.readFileSync(path.join(parentPath, 'feature.txt'), 'utf8')).toBe('solution A\n')
  })

  it('squash merges child commits cleanly into a single parent commit', async () => {
    const { parentPath, childPath } = createParentAndChildWorktrees()
    fs.writeFileSync(path.join(childPath, 'a.txt'), 'one\n', 'utf8')
    git(childPath, 'add', 'a.txt')
    git(childPath, 'commit', '-m', 'step 1')
    fs.writeFileSync(path.join(childPath, 'b.txt'), 'two\n', 'utf8')
    git(childPath, 'add', 'b.txt')
    git(childPath, 'commit', '-m', 'step 2')

    const result = await mergeChildWorktreeIntoParent({
      parentWorktreePath: parentPath,
      childWorktreePath: childPath,
      strategy: 'squash',
      commitMessage: 'Squash child solution'
    })
    expect(result.ok).toBe(true)
    expect(git(parentPath, 'log', '-1', '--pretty=%s')).toBe('Squash child solution')
    expect(fs.existsSync(path.join(parentPath, 'b.txt'))).toBe(true)
  })

  it('refuses merge when child or parent worktree has uncommitted changes', async () => {
    const { parentPath, childPath } = createParentAndChildWorktrees()
    fs.writeFileSync(path.join(childPath, 'dirty.txt'), 'uncommitted\n', 'utf8')

    const dirtyChild = await mergeChildWorktreeIntoParent({
      parentWorktreePath: parentPath,
      childWorktreePath: childPath
    })
    expect(dirtyChild.ok).toBe(false)
    if (!dirtyChild.ok) {
      expect(dirtyChild.blockedReasons).toContain('child-dirty')
    }

    fs.rmSync(path.join(childPath, 'dirty.txt'))
    fs.writeFileSync(path.join(parentPath, 'parent-dirty.txt'), 'wip\n', 'utf8')
    const dirtyParent = await mergeChildWorktreeIntoParent({
      parentWorktreePath: parentPath,
      childWorktreePath: childPath
    })
    expect(dirtyParent.ok).toBe(false)
    if (!dirtyParent.ok) {
      expect(dirtyParent.blockedReasons).toContain('parent-dirty')
    }
  })

  it('detects conflicts, rolls back cleanly when abortOnConflict is true, and preserves conflict state for manual resolution', async () => {
    const { parentPath, childPath } = createParentAndChildWorktrees()
    fs.writeFileSync(path.join(parentPath, 'shared.txt'), 'parent version\n', 'utf8')
    git(parentPath, 'add', 'shared.txt')
    git(parentPath, 'commit', '-m', 'parent change')

    fs.writeFileSync(path.join(childPath, 'shared.txt'), 'child version\n', 'utf8')
    git(childPath, 'add', 'shared.txt')
    git(childPath, 'commit', '-m', 'child change')

    // Auto-merge mode must abort cleanly so parent is never left conflicted.
    const autoAttempt = await mergeChildWorktreeIntoParent({
      parentWorktreePath: parentPath,
      childWorktreePath: childPath,
      abortOnConflict: true
    })
    expect(autoAttempt.ok).toBe(false)
    if (!autoAttempt.ok) {
      expect(autoAttempt.conflicted).toBe(true)
      expect(autoAttempt.conflictedFiles).toEqual(['shared.txt'])
    }
    expect(await detectConflictOperation(parentPath)).toBe('unknown')
    expect(fs.readFileSync(path.join(parentPath, 'shared.txt'), 'utf8')).toBe('parent version\n')

    // Explicit interactive merge preserves conflict markers for the conflict UI.
    const manualAttempt = await mergeChildWorktreeIntoParent({
      parentWorktreePath: parentPath,
      childWorktreePath: childPath,
      abortOnConflict: false
    })
    expect(manualAttempt.ok).toBe(false)
    if (!manualAttempt.ok) {
      expect(manualAttempt.conflicted).toBe(true)
      expect(manualAttempt.conflictedFiles).toEqual(['shared.txt'])
    }
    expect(await detectConflictOperation(parentPath)).toBe('merge')
  })
})
