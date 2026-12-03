import { isTavroSessionId, type TavroSessionId } from './tavro-session-address'

/** A literal Tavro session id for a test, checked by the same predicate production uses. */
export function testTavroSessionId(id: string): TavroSessionId {
  if (!isTavroSessionId(id)) {
    throw new Error(`Not a Tavro session id: ${id}`)
  }
  return id
}
