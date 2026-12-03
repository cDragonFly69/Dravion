import { afterEach, describe, expect, it } from 'vitest'
import { mkdtemp, mkdir, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  authorizeCodeServerWorkspace,
  isCodeWorkspaceNavigation,
  parseCodeServerCommand,
  parseCodeServerOpenRequest
} from './code-server-validation'

const directories: string[] = []
afterEach(async () => {
  await Promise.all(directories.splice(0).map((path) => rm(path, { recursive: true, force: true })))
})

async function fixture() {
  const directory = await mkdtemp(join(tmpdir(), 'code-authority-'))
  directories.push(directory)
  const root = join(directory, 'project')
  await mkdir(root)
  const input = {
    sessionId: 'test-session',
    worktreeId: `repo::${root}`,
    root,
    executionHostId: 'local',
    dark: true
  }
  const resolve = async () => ({
    worktree: { id: input.worktreeId, path: root, hostId: 'local' },
    executionHostId: 'local'
  })
  return { directory, root, input, resolve }
}

describe('Code workspace authority', () => {
  it('authorizes a canonical registered directory and its child', async () => {
    const { root, input, resolve } = await fixture()
    const child = join(root, 'child')
    await mkdir(child)
    await expect(
      authorizeCodeServerWorkspace({ ...input, root: child }, resolve)
    ).resolves.toMatchObject({ root: await realpath(child) })
  })

  it('rejects remote and stale catalog identities before opening local paths', async () => {
    const { input, resolve } = await fixture()
    expect(() => parseCodeServerOpenRequest({ ...input, executionHostId: 'ssh:remote' })).toThrow(
      'registered workspace'
    )
    await expect(
      authorizeCodeServerWorkspace(input, async () => ({
        ...(await resolve()),
        executionHostId: 'ssh:remote'
      }))
    ).rejects.toThrow('no longer belongs')
    await expect(
      authorizeCodeServerWorkspace(input, async () => ({
        ...(await resolve()),
        worktree: { id: 'another', path: input.root }
      }))
    ).rejects.toThrow('no longer belongs')
  })

  it('rejects siblings, files and symlinks that escape the registered root', async () => {
    const { directory, root, input, resolve } = await fixture()
    const outside = join(directory, 'project-other')
    await mkdir(outside)
    const link = join(root, 'escape')
    await symlink(outside, link)
    await expect(
      authorizeCodeServerWorkspace({ ...input, root: outside }, resolve)
    ).rejects.toThrow('no longer belongs')
    await expect(authorizeCodeServerWorkspace({ ...input, root: link }, resolve)).rejects.toThrow(
      'outside'
    )
    const file = join(root, 'file')
    await writeFile(file, 'text')
    await expect(authorizeCodeServerWorkspace({ ...input, root: file }, resolve)).rejects.toThrow(
      'outside'
    )
  })

  it('validates command paths and exact navigation roots', () => {
    expect(() => parseCodeServerCommand({ kind: 'retryDefaultExtensions' })).toThrow(
      'Invalid Code workspace command'
    )
    expect(() => parseCodeServerCommand({ kind: 'openFile', path: '../secret' })).toThrow()
    expect(() => parseCodeServerCommand({ kind: 'openFile', path: '/etc/passwd' })).toThrow()
    expect(parseCodeServerCommand({ kind: 'openFile', path: 'src/file.ts' })).toEqual({
      kind: 'openFile',
      path: 'src/file.ts'
    })
    const origin = 'http://127.0.0.1:32000'
    expect(isCodeWorkspaceNavigation(`${origin}/?folder=/project`, origin, '/project')).toBe(true)
    for (const query of [
      'folder=/other',
      'folder=/project&workspace=/other',
      'folder=/project&folder=/other'
    ]) {
      expect(isCodeWorkspaceNavigation(`${origin}/?${query}`, origin, '/project')).toBe(false)
    }
  })

  it('allows fixed native theme actions without accepting arbitrary commands or theme writes', () => {
    for (const kind of ['selectTheme', 'browseThemeExtensions']) {
      expect(
        parseCodeServerCommand({ kind, command: 'arbitrary.command', query: '@id:other' })
      ).toEqual({ kind })
    }
    expect(() => parseCodeServerCommand({ kind: 'theme', dark: true })).toThrow(
      'Invalid Code workspace command'
    )
    expect(() =>
      parseCodeServerCommand({ kind: 'executeCommand', command: 'workbench.action.selectTheme' })
    ).toThrow('Invalid Code workspace command')
  })
})
