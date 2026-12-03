import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  LEGACY_SERVE_LAUNCHD_LABEL_PREFIX,
  SERVE_LAUNCHD_LABEL_PREFIX
} from './serve-bundle-coordination'
import { listInstalledServeServiceUnits } from './serve-service-unit-removal'

const roots: string[] = []

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

describe('serve service removal migration', () => {
  it('finds both current and old launchd registrations for uninstall', async () => {
    const home = await mkdtemp(join(tmpdir(), 'tavro-serve-services-'))
    roots.push(home)
    const launchAgents = join(home, 'Library', 'LaunchAgents')
    await mkdir(launchAgents, { recursive: true })
    await Promise.all(
      [SERVE_LAUNCHD_LABEL_PREFIX, LEGACY_SERVE_LAUNCHD_LABEL_PREFIX].map((prefix) =>
        writeFile(join(launchAgents, `${prefix}.plist`), '')
      )
    )

    const units = await listInstalledServeServiceUnits('darwin', home)

    expect(units.map((unit) => unit.name).sort()).toEqual(
      [SERVE_LAUNCHD_LABEL_PREFIX, LEGACY_SERVE_LAUNCHD_LABEL_PREFIX].sort()
    )
  })
})
