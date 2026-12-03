import { createHash } from 'node:crypto'
import { readFileSync, realpathSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { TAVROD_LAUNCHER_FILENAME, TAVROD_SERVER_ENTRY_FILENAME } from './tavrod-artifacts'

export const TAVROD_BUILD_HASH_LENGTH = 16

/** The launcher embeds its server digest, keeping the hash older clients calculate. */
export function hashTavrodLauncher(entryPath: string): string {
  const entry = realpathSync(entryPath)
  const launcher =
    basename(entry) === TAVROD_SERVER_ENTRY_FILENAME
      ? join(dirname(entry), TAVROD_LAUNCHER_FILENAME)
      : entry
  return createHash('sha256')
    .update(readFileSync(launcher))
    .digest('hex')
    .slice(0, TAVROD_BUILD_HASH_LENGTH)
}
