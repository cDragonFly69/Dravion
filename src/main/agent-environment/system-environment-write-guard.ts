import { createHash } from 'node:crypto'
import { constants } from 'node:fs'
import { open } from 'node:fs/promises'
import { isAbsolute } from 'node:path'
import { quotePosixShell } from '../../shared/shell/launch/shell-argument-quoting'
import { readManagedHookProcessIdentity } from '../agent-hooks/installation/locking/managed-hook-owner-identity'
import { readLocalFileBounded } from '../filesystem/local-file-io/local-regular-file-read'
import { isSystemEnvironmentRecord, SYSTEM_ENVIRONMENT_MAX_BYTES } from './system-environment-codec'

type FileWitness = { path: string; identity: string; sha256: string }
export type SystemEnvironmentWriteGuard = {
  journal: FileWitness
  lock: FileWitness
  parent: { pid: number; identity: string }
}

async function readWitness(path: string): Promise<{ witness: FileWitness; contents: string }> {
  const handle = await open(
    path,
    constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0)
  )
  try {
    const stat = await handle.stat()
    if (!stat.isFile() || stat.size > SYSTEM_ENVIRONMENT_MAX_BYTES) {
      throw new Error('System environment ownership witness is invalid')
    }
    const bytes = await readLocalFileBounded(handle, SYSTEM_ENVIRONMENT_MAX_BYTES, stat.size)
    return {
      witness: {
        path,
        identity: `${stat.dev}:${stat.ino}`,
        sha256: createHash('sha256').update(bytes).digest('hex')
      },
      contents: bytes.toString('utf8')
    }
  } finally {
    await handle.close()
  }
}

export async function createSystemEnvironmentWriteGuard(
  journalPath: string,
  lockPath: string
): Promise<SystemEnvironmentWriteGuard> {
  const [journal, lock] = await Promise.all([readWitness(journalPath), readWitness(lockPath)])
  const owner: unknown = JSON.parse(lock.contents)
  const identity = await readManagedHookProcessIdentity(process.pid)
  if (
    !isSystemEnvironmentRecord(owner) ||
    owner.pid !== process.pid ||
    typeof identity !== 'string' ||
    identity.startsWith('runtime:') ||
    owner.processIdentity !== identity
  ) {
    throw new Error('The original system environment owner is no longer available')
  }
  return { journal: journal.witness, lock: lock.witness, parent: { pid: process.pid, identity } }
}

function witnessChecks(witness: FileWitness): string[] {
  if (
    !isAbsolute(witness.path) ||
    !/^\d+:\d+$/.test(witness.identity) ||
    !/^[0-9a-f]{64}$/.test(witness.sha256)
  ) {
    throw new Error('Invalid system environment write guard')
  }
  const path = quotePosixShell(witness.path)
  return [
    `[ ! -L ${path} ] && [ -f ${path} ] || exit 75`,
    `[ "$(/usr/bin/stat -f '%d:%i' ${path} 2>/dev/null)" = ${quotePosixShell(witness.identity)} ] || exit 75`,
    `[ "$(/usr/bin/shasum -a 256 < ${path} 2>/dev/null | /usr/bin/cut -d ' ' -f 1)" = ${quotePosixShell(witness.sha256)} ] || exit 75`
  ]
}

export function buildMacSystemEnvironmentWriteGuard(guard: SystemEnvironmentWriteGuard): string {
  const identity = /^darwin:([0-9a-f-]{36}):(.+)$/i.exec(guard.parent.identity)
  if (!Number.isSafeInteger(guard.parent.pid) || guard.parent.pid <= 0 || !identity) {
    throw new Error('The original macOS environment owner cannot be verified')
  }
  // Run inside the authorized shell: a delayed AppleScript must not outlive its original owner.
  return [
    'set -eu',
    ...witnessChecks(guard.lock),
    ...witnessChecks(guard.journal),
    `[ "$(/usr/sbin/sysctl -n kern.bootsessionuuid 2>/dev/null)" = ${quotePosixShell(identity[1])} ] || exit 75`,
    `tavro_parent_identity=$(/usr/bin/env LC_ALL=C LANG=C /bin/ps -o lstart= -o command= -p ${guard.parent.pid} 2>/dev/null) || exit 75`,
    `tavro_parent_identity=$(printf '%s' "$tavro_parent_identity" | /usr/bin/sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')`,
    `[ "$tavro_parent_identity" = ${quotePosixShell(identity[2])} ] || exit 75`
  ].join('\n')
}
