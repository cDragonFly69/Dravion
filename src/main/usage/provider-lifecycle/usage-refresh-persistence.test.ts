import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { CodexUsageStore } from '../../codex-usage/store'
import { codexUsageProvider } from '../../codex-usage/codex-usage-provider'
import { createTestUsageStoreHost } from '../usage-store-host-test-fixture'

it('releases a completed scan before telemetry and drains its saved state on shutdown', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'tavro-usage-refresh-'))
  const telemetryStarted = Promise.withResolvers<void>()
  const telemetryAllowed = Promise.withResolvers<boolean>()
  const host = createTestUsageStoreHost({ userDataPath: directory })
  host.telemetry.isEnabled = () => {
    telemetryStarted.resolve()
    return telemetryAllowed.promise
  }
  const file = join(directory, 'tavro-codex-usage.json')
  await writeFile(
    file,
    JSON.stringify({
      schemaVersion: 8,
      sessions: [],
      dailyAggregates: [],
      scanState: { enabled: true }
    })
  )
  const scan = vi.spyOn(codexUsageProvider, 'scan').mockResolvedValue({
    sessions: [],
    dailyAggregates: []
  })
  const store = new CodexUsageStore(host)
  try {
    const refresh = store.refresh(true)
    await Promise.race([refresh, telemetryStarted.promise])
    expect(store.getScanState().isScanning).toBe(false)
    const refreshed = await refresh
    expect(refreshed.isScanning).toBe(false)
    expect(refreshed.lastScanError).toBeNull()
    await telemetryStarted.promise
    let drained = false
    const flush = store.flush().then(() => {
      drained = true
    })
    await Promise.resolve()
    expect(drained).toBe(false)
    telemetryAllowed.resolve(false)
    await flush
    const persisted = JSON.parse(await readFile(file, 'utf8'))
    expect(persisted.scanState.lastScanCompletedAt).toBe(refreshed.lastScanCompletedAt)
    expect(persisted.worktreeFingerprint).toBe('[]')
    expect(persisted).not.toHaveProperty('processedFiles')
  } finally {
    telemetryAllowed.resolve(false)
    await store.settleScansForShutdown()
    await store.flush()
    scan.mockRestore()
    await rm(directory, { recursive: true, force: true })
  }
})
