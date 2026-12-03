/** Persist journals in owner-only profile sidecars: older profile schemas drop unknown fields but retain fences, so an in-profile journal could vanish on downgrade. Unreadable journals fail closed. */
import {
  MAX_TAVROD_MIGRATION_SOURCE_CUTOVERS,
  isRetainedTavrodMigrationSourceCutover,
  parseTavrodMigrationSourceCutover,
  type TavrodMigrationSourceCutover
} from '../../../../shared/tavrod-migration/tavrod-migration-source-cutover'
import {
  createMigrationJournalDirectory,
  orderMigrationJournalChain
} from './migration-journal-directory'

class TavrodMigrationCutoverJournalUnreadableError extends Error {
  constructor(detail: string) {
    super(`The migration journal cannot be read, so the SSH host stays fenced: ${detail}`)
    this.name = 'TavrodMigrationCutoverJournalUnreadableError'
  }
}

type JournalChangeListener = (userDataPath: string) => void
let journalChangeListener: JournalChangeListener | null = null

export function setTavrodMigrationJournalChangeListener(
  listener: JournalChangeListener | null
): void {
  journalChangeListener = listener
}

const journals = createMigrationJournalDirectory({
  directoryName: 'tavrod-migration-cutovers',
  // A manifest carries catalog rows and dormant session state, never scrollback bytes.
  maxFileBytes: 16 * 1024 * 1024,
  parse: parseTavrodMigrationSourceCutover,
  unreadable: (detail) => new TavrodMigrationCutoverJournalUnreadableError(detail),
  onChange: (userDataPath) => journalChangeListener?.(userDataPath)
})

export function tavrodMigrationCutoverJournalDirectory(userDataPath: string): string {
  return journals.directory(userDataPath)
}

/** Never skip an unreadable or untrusted journal. */
export function listTavrodMigrationSourceCutovers(
  userDataPath: string
): TavrodMigrationSourceCutover[] {
  return journals.list(userDataPath)
}

export function findTavrodMigrationSourceCutoverForTarget(
  userDataPath: string,
  sshTargetId: string
): TavrodMigrationSourceCutover | null {
  const chain = listTavrodMigrationCutoverChainForTarget(userDataPath, sshTargetId)
  return chain.at(-1) ?? null
}

/** Oldest first; throws unless the target's journals form one chain of delta moves. */
export function listTavrodMigrationCutoverChainForTarget(
  userDataPath: string,
  sshTargetId: string
): TavrodMigrationSourceCutover[] {
  const matches = listTavrodMigrationSourceCutovers(userDataPath).filter(
    (cutover) => cutover.sshTargetId === sshTargetId
  )
  return orderMigrationJournalChain(
    matches,
    (detail) => new TavrodMigrationCutoverJournalUnreadableError(detail),
    `SSH target ${sshTargetId}`
  )
}

/** Flush before returning so later fence writes always have a durable journal. */
export function writeTavrodMigrationSourceCutover(
  userDataPath: string,
  cutover: TavrodMigrationSourceCutover
): void {
  const parsed = parseTavrodMigrationSourceCutover(cutover)
  const existing = listTavrodMigrationSourceCutovers(userDataPath)
  // Finished retained cutovers can wait two releases; only in-flight journals count toward the bound.
  const inFlight = existing.filter(
    (entry) => entry.phase !== 'source-retired' && !isRetainedTavrodMigrationSourceCutover(entry)
  )
  if (
    !existing.some((entry) => entry.migrationId === parsed.migrationId) &&
    inFlight.length >= MAX_TAVROD_MIGRATION_SOURCE_CUTOVERS
  ) {
    throw new Error('tavrod_migration_cutover_capacity_exceeded')
  }
  journals.write(userDataPath, parsed)
}

export function removeTavrodMigrationSourceCutover(userDataPath: string, migrationId: string): void {
  journals.remove(userDataPath, migrationId)
}

export function removeTavrodMigrationJournalsForDestination(
  userDataPath: string,
  sshTargetId: string,
  environmentId: string
): void {
  for (const cutover of listTavrodMigrationSourceCutovers(userDataPath)) {
    if (cutover.sshTargetId === sshTargetId && cutover.destinationEnvironmentId === environmentId) {
      removeTavrodMigrationSourceCutover(userDataPath, cutover.migrationId)
    }
  }
}
