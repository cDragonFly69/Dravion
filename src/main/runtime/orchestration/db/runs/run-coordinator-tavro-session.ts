import { tavroSessionAddressSql } from '../tavro-session-address-sql'
import type { TavroSessionId } from '../../../../../shared/agent-session/identity/tavro-session-address'
import type { RunRow } from '../orchestration-records'

type RunCoordinatorTavroSessionFields = Pick<
  RunRow,
  'coordinator_tavro_session_id' | 'coordinator_tavro_session_id_generation' | 'consumer_generation'
>

/** Count a coordinator session id only at its stamped consumer generation; older writers bump generation without clearing it. */
export function currentRunCoordinatorTavroSessionId(
  run: RunCoordinatorTavroSessionFields
): TavroSessionId | null {
  return run.coordinator_tavro_session_id_generation === run.consumer_generation
    ? run.coordinator_tavro_session_id
    : null
}

/** The same rule in SQL, for a `runs` row named `row` (a table name, alias, or `NEW`). */
export function currentRunCoordinatorTavroSessionIdSql(row: string): string {
  return `(CASE WHEN ${row}.coordinator_tavro_session_id_generation = ${row}.consumer_generation
    THEN ${row}.coordinator_tavro_session_id END)`
}

/** The coordinator's `tavro_session_id:<id>` address in SQL; NULL when it has no current Tavro session id. */
export function currentRunCoordinatorSessionAddressSql(row: string): string {
  return tavroSessionAddressSql(currentRunCoordinatorTavroSessionIdSql(row))
}
