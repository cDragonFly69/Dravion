import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { cleanupE2EDaemons } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'

type ProcessRow = { pid: number; parent: number; command: string }

function processes(): ProcessRow[] {
  return execFileSync('/bin/ps', ['-axo', 'pid=,ppid=,command='], {
    encoding: 'utf8',
    timeout: 5_000
  })
    .split('\n')
    .flatMap((line) => {
      const match = /^\s*(\d+)\s+(\d+)\s+(.+)$/.exec(line)
      return match ? [{ pid: Number(match[1]), parent: Number(match[2]), command: match[3] }] : []
    })
}

export function createOwnedProcessTracker(temporary: string) {
  assert.ok(temporary.startsWith('/private/tmp/dravion-code-theme-'))
  const owned = new Map<number, ProcessRow>()
  const observationErrors: string[] = []
  const observe = () => {
    const rows = processes()
    const live = new Map(rows.map((row) => [row.pid, row]))
    const scoped = new Set(
      rows
        .filter((row) => row.pid !== process.pid && row.command.includes(temporary))
        .map((row) => row.pid)
    )
    for (const row of owned.values()) {
      if (live.get(row.pid)?.command === row.command) {
        scoped.add(row.pid)
      }
    }
    let previous = -1
    while (previous !== scoped.size) {
      previous = scoped.size
      for (const row of rows) {
        if (scoped.has(row.parent)) {
          scoped.add(row.pid)
        }
      }
    }
    for (const row of rows) {
      if (scoped.has(row.pid)) {
        owned.set(row.pid, row)
      }
    }
    return [...owned.values()].filter((row) => live.get(row.pid)?.command === row.command)
  }
  const timer = setInterval(() => {
    try {
      observe()
    } catch (error) {
      observationErrors.push(String(error))
    }
  }, 250)
  timer.unref()
  const signal = (row: ProcessRow, value: NodeJS.Signals) => {
    if (!observe().some((current) => current.pid === row.pid && current.command === row.command)) {
      return
    }
    try {
      process.kill(row.pid, value)
    } catch (error) {
      if (!(error && typeof error === 'object' && 'code' in error && error.code === 'ESRCH')) {
        throw error
      }
    }
  }
  return {
    observe,
    async cleanup(profile: string) {
      clearInterval(timer)
      const before = observe()
      for (const row of before.toReversed()) {
        signal(row, 'SIGTERM')
      }
      await cleanupE2EDaemons(profile)
      const deadline = Date.now() + 3_000
      while (observe().length && Date.now() < deadline) {
        await delay(50)
      }
      for (const row of observe().toReversed()) {
        signal(row, 'SIGKILL')
      }
      const finalDeadline = Date.now() + 3_000
      while (observe().length && Date.now() < finalDeadline) {
        await delay(50)
      }
      const remaining = observe()
      assert.deepEqual(remaining, [], 'Disposable Electron/Code processes survived cleanup')
      assert.deepEqual(observationErrors, [], 'Process ownership observations failed')
      return {
        beforeCleanup: before,
        observed: [...owned.values()],
        remaining,
        observationErrors,
        scope:
          'Unique temporary paths and their observed descendants; detached children between observations are not proven absent.'
      }
    }
  }
}
