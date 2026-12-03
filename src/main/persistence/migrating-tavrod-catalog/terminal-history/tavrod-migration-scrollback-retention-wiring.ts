import type { Store } from '../../loading-store/store'
import {
  listTavrodMigrationSourceCutovers,
  setTavrodMigrationJournalChangeListener
} from '../cutover-journals/tavrod-migration-cutover-journal'

export function installTavrodMigrationScrollbackRetention(
  userDataPath: string,
  store: Pick<Store, 'syncTavrodMigrationScrollbackRetention'>
): void {
  const sync = (path: string): void => {
    try {
      // Retain bytes until durable commit/abort; closed tabs must still upload on retry.
      const pending = listTavrodMigrationSourceCutovers(path).filter(
        (cutover) => cutover.phase === 'source-fenced' || cutover.phase === 'destination-staged'
      )
      store.syncTavrodMigrationScrollbackRetention(pending.map((cutover) => cutover.manifest))
    } catch (error) {
      // An unreadable journal keeps whatever is held; releasing on a guess could lose bytes.
      console.warn('[tavrod-migration] Could not sync scrollback retention:', error)
    }
  }
  setTavrodMigrationJournalChangeListener(sync)
  sync(userDataPath)
}
