import { isAgentSessionId } from '../lifecycle/agent-session-record'
import { isTerminalHandle } from '../../terminal/terminal-handle-prefix'
import { TAVRO_SESSION_ADDRESS_PREFIX } from './tavro-session-address-prefix'

/** Tavro-minted structured session identity (record id/TAVRO_AGENT_SESSION_ID), never provider identity. Orchestration stores bare lineage-root ids after /clear,
 * not live replacement ids; derive mail spelling tavro_session_id:<id> alongside run:/dispatch: addresses.
 * Resolve execution location from records. PTYs have no id today; never use pane keys because later agents inherit panes. */

declare const tavroSessionIdBrand: unique symbol
declare const tavroSessionAddressBrand: unique symbol

/** A bare Tavro session id; only `isTavroSessionId` and `parseTavroSessionAddress` produce one. */
export type TavroSessionId = string & { readonly [tavroSessionIdBrand]: true }
/** An `tavro_session_id:<id>` mail address; only `formatTavroSessionAddress` produces one. */
export type TavroSessionAddress = string & { readonly [tavroSessionAddressBrand]: true }

export function isTavroSessionId(id: string): id is TavroSessionId {
  return isAgentSessionId(id) && !isTerminalHandle(id)
}

/** A plain random UUID; the agent is on the record, never in the ID. */
export function createTavroSessionId(randomUuid: () => string): TavroSessionId {
  const id = randomUuid()
  // Always true for a UUID; the check brands the id without a type assertion.
  if (!isTavroSessionId(id)) {
    throw new Error(`Not a Tavro session id: ${id}`)
  }
  return id
}

export function formatTavroSessionAddress(tavroSessionId: TavroSessionId): TavroSessionAddress {
  const address = `${TAVRO_SESSION_ADDRESS_PREFIX}${tavroSessionId}`
  // Always true for a checked id; the check brands the address without a type assertion.
  if (!isTavroSessionAddress(address)) {
    throw new Error(`Not a Tavro session id: ${tavroSessionId}`)
  }
  return address
}

/** The bare Tavro session id of an `tavro_session_id:<id>` address; anything else reads as null. */
export function parseTavroSessionAddress(address: string | null | undefined): TavroSessionId | null {
  if (!address?.startsWith(TAVRO_SESSION_ADDRESS_PREFIX)) {
    return null
  }
  const id = address.slice(TAVRO_SESSION_ADDRESS_PREFIX.length)
  return isTavroSessionId(id) ? id : null
}

function isTavroSessionAddress(address: string): address is TavroSessionAddress {
  return parseTavroSessionAddress(address) !== null
}
