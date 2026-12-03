import { execFileSync } from 'node:child_process'

type ProcessRow = { pid: number; parent: number; command: string }

function readProcesses(): ProcessRow[] {
  return execFileSync('/bin/ps', ['-axo', 'pid=,ppid=,command='], { encoding: 'utf8' })
    .split('\n')
    .flatMap((line) => {
      const match = /^\s*(\d+)\s+(\d+)\s+(.+)$/.exec(line)
      return match ? [{ pid: Number(match[1]), parent: Number(match[2]), command: match[3] }] : []
    })
}

export function observeCodeProcesses(project: string): ProcessRow[] {
  const rows = readProcesses()
  const roots = rows.filter(
    (row) => row.command.includes(project) && row.command.includes('code-server-supervisor-entry')
  )
  const owned = new Map(roots.map((row) => [row.pid, row]))
  let size = -1
  while (owned.size !== size) {
    size = owned.size
    for (const row of rows) {
      if (owned.has(row.parent)) {
        owned.set(row.pid, row)
      }
    }
  }
  return [...owned.values()]
}

export function remainingCodeProcesses(observed: ProcessRow[]): ProcessRow[] {
  const current = new Map(readProcesses().map((row) => [row.pid, row]))
  return observed.filter((row) => current.get(row.pid)?.command === row.command)
}
