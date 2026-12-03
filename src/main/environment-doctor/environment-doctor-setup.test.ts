import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { EnvironmentDoctorDeps } from './environment-doctor-check'
import { checkSetup } from './environment-doctor-setup'

const temporaryRoots: string[] = []

function createRepo(): string {
  const root = mkdtempSync(join(tmpdir(), 'tavro-environment-doctor-'))
  temporaryRoots.push(root)
  return root
}

function createDeps(): EnvironmentDoctorDeps {
  return {
    platform: 'darwin',
    prepare: vi.fn(async () => undefined),
    run: vi.fn(async () => ({ code: 0, stdout: '', stderr: '', timedOut: false })),
    findCommands: vi.fn(async () => new Set<string>()),
    detectAgents: vi.fn(async () => []),
    readFile: vi.fn(async () => null),
    exists: vi.fn(async () => false),
    isDirectory: vi.fn(async () => true),
    freeBytes: vi.fn(async () => null),
    runSetupScript: vi.fn(async () => ({ code: 0, stdout: '', stderr: '', timedOut: false }))
  }
}

function createContext(root: string, options: { runSetup?: boolean } = {}) {
  const readPaths: string[] = []
  return {
    readPaths,
    context: {
      root,
      runSetup: options.runSetup ?? false,
      checkout: { kind: 'not-checkout' as const },
      impliesInstall: true,
      readRepoFile: async (relativePath: string) => {
        readPaths.push(relativePath)
        return readFileSync(join(root, relativePath), 'utf8')
      }
    }
  }
}

afterEach(() => {
  for (const root of temporaryRoots.splice(0)) rmSync(root, { recursive: true, force: true })
})

describe('checkSetup project YAML selection', () => {
  it('reads tavro.yaml when identical current and legacy files coexist', async () => {
    const root = createRepo()
    const contents = 'scripts:\n  setup: npm ci\n'
    writeFileSync(join(root, 'tavro.yaml'), contents)
    writeFileSync(join(root, 'orca.yaml'), contents)
    const { context, readPaths } = createContext(root)

    const checks = await checkSetup(createDeps(), context)

    expect(readPaths).toEqual(['tavro.yaml'])
    expect(checks[0]).toMatchObject({ id: 'setup.run', status: 'warn' })
  })

  it('reports the legacy filename when it is the selected setup input', async () => {
    const root = createRepo()
    writeFileSync(join(root, 'orca.yaml'), 'scripts:\n  setup: npm ci\n')
    const deps = createDeps()
    vi.mocked(deps.runSetupScript).mockResolvedValue({
      code: 1,
      stdout: '',
      stderr: 'failed',
      timedOut: false
    })
    const { context, readPaths } = createContext(root, { runSetup: true })

    const checks = await checkSetup(deps, context)

    expect(readPaths).toEqual(['orca.yaml'])
    expect(checks[0]?.remediation).toContain('Fix scripts.setup in orca.yaml')
  })

  it('fails explicitly when current and legacy files disagree', async () => {
    const root = createRepo()
    writeFileSync(join(root, 'tavro.yaml'), 'scripts:\n  setup: npm ci\n')
    writeFileSync(join(root, 'orca.yaml'), 'scripts:\n  setup: pnpm install\n')
    const { context } = createContext(root)

    await expect(checkSetup(createDeps(), context)).rejects.toThrow('exist with different contents')
  })
})
