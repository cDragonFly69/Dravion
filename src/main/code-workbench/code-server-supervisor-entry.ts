import { spawnProcess } from '@tavro/process-host'
import { setTimeout as delay } from 'node:timers/promises'
import {
  collectDescendantRows,
  hasUnambiguousStartIdentity,
  readProcessTable,
  readProcessTableBeforeDeadline,
  type DescendantSnapshot
} from '../pty/process-retirement/pty-descendant-termination'
import { terminateDescendantSnapshotWithVerdict } from '../pty/process-retirement/pty-descendant-exit-verification'
import { assignHostProcessToStrictKillOnCloseJob } from '../windows/windows-pty-job'
import type { ProcessTableRow } from '../pty/process-retirement/pty-process-table-parser'

const SNAPSHOT_INTERVAL_MS = 500
const IDENTITY_SETTLE_MS = 1_050
let stopping = false
let snapshot: DescendantSnapshot | null = null
let capture: Promise<void> | undefined

function remember(next: DescendantSnapshot, table: ProcessTableRow[]): void {
  const live = new Map(table.map((row) => [row.pid, row]))
  const retained =
    snapshot?.descendants.filter((row) => {
      const current = live.get(row.pid)
      return (
        current &&
        !current.zombie &&
        current.startedAt === row.startedAt &&
        current.pgid === row.pgid
      )
    }) ?? []
  const rows = new Map(retained.map((row) => [row.pid, row]))
  const times: Record<string, number> = {}
  for (const row of retained) {
    times[String(row.pid)] =
      snapshot!.capturedAtMsByPid?.[String(row.pid)] ?? snapshot!.capturedAtMs
  }
  for (const row of next.descendants) {
    rows.set(row.pid, row)
    times[String(row.pid)] = next.capturedAtMs
  }
  snapshot = { ...next, descendants: [...rows.values()], capturedAtMsByPid: times }
}

function observe(): Promise<void> {
  return (capture ??= readProcessTableBeforeDeadline(readProcessTable, 1_000)
    .then((table) => {
      if (table) {
        remember(collectDescendantRows(process.pid, table.rows, table.capturedAtMs), table.rows)
      }
    })
    .finally(() => {
      capture = undefined
    }))
}

async function stop(): Promise<void> {
  if (stopping) {
    return
  }
  stopping = true
  clearInterval(observation)
  process.stdin.pause()
  if (process.platform === 'win32') {
    process.exit(0)
  }
  try {
    await capture
    await observe()
    if (
      snapshot?.descendants.some(
        (row) =>
          !hasUnambiguousStartIdentity(
            row,
            snapshot!.capturedAtMsByPid?.[String(row.pid)] ?? snapshot!.capturedAtMs
          )
      )
    ) {
      // Keep the ancestry alive until second-resolution process identities can prove a later escalation.
      await delay(IDENTITY_SETTLE_MS)
      await observe()
    }
    if (!snapshot) {
      throw new Error('Code process ownership could not be observed.')
    }
    const verdict = await terminateDescendantSnapshotWithVerdict(snapshot, {
      requireIdentityBeforeSignal: true,
      keepAlive: true
    })
    if (verdict !== 'exited') {
      throw new Error('Code descendant exit could not be verified.')
    }
    process.exit(0)
  } catch (error) {
    console.error(
      '[code-workbench] Supervisor cleanup failed:',
      error instanceof Error ? error.message : 'Unknown error'
    )
    process.exit(1)
  }
}

// This child never becomes a daemon: losing the Electron-owned pipe starts the same verified cleanup.
// Snapshot before parent death so already observed detached children keep their ownership proof;
// stop() clears this process-owned sampler before teardown. Unobserved short-lived ancestry is not proven.
const observation =
  process.platform === 'win32'
    ? undefined
    : setInterval(() => {
        if (!stopping) {
          void observe()
        }
      }, SNAPSHOT_INTERVAL_MS)
for (const signal of ['SIGTERM', 'SIGINT', 'SIGHUP'] as const) {
  process.on(signal, () => {
    void stop()
  })
}
process.stdin.once('end', () => {
  void stop()
})
process.stdin.once('close', () => {
  void stop()
})
process.stdin.resume()

const args = process.argv.slice(2)
if (process.platform === 'win32' && !assignHostProcessToStrictKillOnCloseJob()) {
  console.error('[code-workbench] Strict process ownership is unavailable.')
  process.exit(1)
} else if (!args[0]) {
  console.error('[code-workbench] Missing Code server entry.')
  void stop()
} else {
  const child = spawnProcess({
    program: process.execPath,
    args,
    env: process.env,
    stdio: ['ignore', 'inherit', 'inherit']
  })
  child.once('error', () => {
    console.error('[code-workbench] Code server failed to start.')
    void stop()
  })
  child.once('exit', () => {
    void stop()
  })
  if (process.platform !== 'win32') {
    void observe()
  }
}
