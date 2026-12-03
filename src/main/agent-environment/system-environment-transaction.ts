import { randomUUID } from 'node:crypto'
import type {
  AgentEnvironmentAgent,
  SystemEnvironmentChange,
  SystemEnvironmentRestore,
  SystemEnvironmentSnapshot,
  SystemPreferenceKey
} from '../../shared/agent-environment/agent-environment-types'
import {
  createSystemEnvironmentAdapter,
  SystemEnvironmentWriteError,
  type SystemEnvironmentAdapter
} from './system-environment-adapter'
import {
  equalSystemPreference,
  parseSystemEnvironmentChanges,
  parseSystemEnvironmentSnapshot,
  validateSystemEnvironmentAgent,
  validateSystemEnvironmentRestoreId
} from './system-environment-codec'
import {
  SystemEnvironmentJournal,
  readSystemEnvironmentHostIdentity,
  systemEnvironmentJournalPath,
  withSystemEnvironmentLock,
  type SystemEnvironmentHostIdentity,
  type SystemEnvironmentLock
} from './system-environment-journal'

type TransactionOptions = {
  adapter?: SystemEnvironmentAdapter
  journalPath?: string
  lock?: SystemEnvironmentLock
  hostIdentity?: SystemEnvironmentHostIdentity
}

function conflictsFor(
  record: SystemEnvironmentRestore,
  snapshot: SystemEnvironmentSnapshot
): SystemPreferenceKey[] {
  return record.changes
    .filter(({ key, before, after }) => {
      const current = snapshot.preferences[key]
      return !equalSystemPreference(current, before) && !equalSystemPreference(current, after)
    })
    .map(({ key }) => key)
}

export class SystemEnvironmentTransaction {
  private readonly adapter: SystemEnvironmentAdapter
  private readonly journalPath: string
  private readonly lock: SystemEnvironmentLock
  private readonly hostIdentity: SystemEnvironmentHostIdentity

  constructor(options: TransactionOptions = {}) {
    this.adapter = options.adapter ?? createSystemEnvironmentAdapter()
    this.journalPath = options.journalPath ?? systemEnvironmentJournalPath()
    this.lock = options.lock ?? withSystemEnvironmentLock
    this.hostIdentity = options.hostIdentity ?? readSystemEnvironmentHostIdentity
  }

  async status(): Promise<SystemEnvironmentRestore | null> {
    if (!(await SystemEnvironmentJournal.exists(this.journalPath))) {
      return null
    }
    return this.locked(async (journal) => {
      const record = journal.read()
      if (!record) {
        return null
      }
      const snapshot = await this.read()
      await journal.assertOwnership()
      return { ...record, conflicts: conflictsFor(record, snapshot) }
    })
  }

  async apply(
    agent: AgentEnvironmentAgent,
    input: SystemEnvironmentChange[]
  ): Promise<SystemEnvironmentRestore> {
    validateSystemEnvironmentAgent(agent)
    const changes = parseSystemEnvironmentChanges(input)
    return this.locked(async (journal) => {
      if (journal.read()) {
        throw new Error('Restore the existing system environment change first')
      }
      const snapshot = await this.read()
      if (!snapshot.configurable) {
        throw new Error('System environment configuration is unavailable on this platform')
      }
      if (
        changes.some(({ key, before }) => !equalSystemPreference(snapshot.preferences[key], before))
      ) {
        throw new Error(
          'System preferences changed since the environment check; check again before configuring'
        )
      }
      const prepared: SystemEnvironmentRestore = {
        id: randomUUID(),
        agent,
        createdAt: Date.now(),
        phase: 'prepared',
        changes,
        conflicts: []
      }
      await journal.write(prepared)
      for (const change of changes) {
        const current = await this.read()
        await journal.assertOwnership()
        if (!equalSystemPreference(current.preferences[change.key], change.before)) {
          throw new Error(
            `System ${change.key} changed during configuration; the restore record was preserved`
          )
        }
        await this.writeAndVerify(journal, change, 'after')
      }
      const verified = await this.read()
      if (
        changes.some(({ key, after }) => !equalSystemPreference(verified.preferences[key], after))
      ) {
        throw new Error(
          'System environment configuration could not be verified; the restore record was preserved'
        )
      }
      const applied: SystemEnvironmentRestore = { ...prepared, phase: 'applied' }
      await journal.write(applied)
      return applied
    })
  }

  async restore(id: string): Promise<void> {
    validateSystemEnvironmentRestoreId(id)
    return this.locked(async (journal) => {
      const record = journal.read()
      if (!record || record.id !== id) {
        throw new Error('The system environment restore record no longer matches')
      }
      await journal.write({ ...record, phase: 'restoring', conflicts: [] })
      const failures: SystemPreferenceKey[] = []
      let authorizationCancelled = false
      for (const change of record.changes) {
        const current = await this.read()
        await journal.assertOwnership()
        if (equalSystemPreference(current.preferences[change.key], change.before)) {
          continue
        }
        if (!equalSystemPreference(current.preferences[change.key], change.after)) {
          continue
        }
        try {
          if (!current.configurable) {
            throw new Error('This platform is read only')
          }
          await this.writeAndVerify(journal, change, 'before')
        } catch (error) {
          await journal.assertOwnership()
          failures.push(change.key)
          authorizationCancelled ||= error instanceof SystemEnvironmentWriteError && error.cancelled
        }
      }
      const snapshot = await this.read()
      const conflicts = conflictsFor(record, snapshot)
      const pending = record.changes.filter(
        ({ key, before }) => !equalSystemPreference(snapshot.preferences[key], before)
      )
      if (pending.length === 0) {
        await journal.remove()
        return
      }
      await journal.write({ ...record, phase: 'restoring', conflicts })
      if (conflicts.length > 0) {
        throw new Error(
          `System preferences changed after configuration: ${conflicts.join(', ')}; those values and the restore record were preserved`
        )
      }
      const failed = failures.length > 0 ? failures : pending.map(({ key }) => key)
      throw new Error(
        `Could not restore system ${failed.join(', ')}; ${authorizationCancelled ? 'authorization was cancelled; ' : ''}the restore record was preserved for retry`
      )
    })
  }

  private locked<T>(operation: (journal: SystemEnvironmentJournal) => Promise<T>): Promise<T> {
    return SystemEnvironmentJournal.locked(
      this.journalPath,
      this.lock,
      this.hostIdentity,
      operation
    )
  }

  private async read(): Promise<SystemEnvironmentSnapshot> {
    return parseSystemEnvironmentSnapshot(await this.adapter.read())
  }

  private async writeAndVerify(
    journal: SystemEnvironmentJournal,
    change: SystemEnvironmentChange,
    target: 'before' | 'after'
  ): Promise<void> {
    await journal.assertOwnership()
    try {
      await this.adapter.write(change.key, change[target], await journal.writeGuard())
    } catch (error) {
      if (error instanceof SystemEnvironmentWriteError) {
        throw error
      }
      throw new SystemEnvironmentWriteError(change.key)
    }
    const verified = await this.read()
    await journal.assertOwnership()
    if (!equalSystemPreference(verified.preferences[change.key], change[target])) {
      throw new Error(`Could not verify system ${change.key}; the restore record was preserved`)
    }
  }
}
