import { TAVRO_SESSION_ADDRESS_PREFIX } from '../../../../shared/agent-session/identity/tavro-session-address-prefix'

/** Format bare ids as session addresses (NULL stays NULL); never strip addresses and risk matching handles or Runs. */
export function tavroSessionAddressSql(tavroSessionIdSql: string): string {
  return `('${TAVRO_SESSION_ADDRESS_PREFIX}' || ${tavroSessionIdSql})`
}

/** The bare id a session address names, NULL for anything else; comparing ids lets the id index serve. */
export function tavroSessionIdOfAddressSql(addressSql: string): string {
  return `(CASE WHEN substr(${addressSql}, 1, ${TAVRO_SESSION_ADDRESS_PREFIX.length}) = '${TAVRO_SESSION_ADDRESS_PREFIX}'
    THEN substr(${addressSql}, ${TAVRO_SESSION_ADDRESS_PREFIX.length + 1}) END)`
}
