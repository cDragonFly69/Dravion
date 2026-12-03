import { hostname } from 'node:os'
import type { TavroSignInServer } from '../../shared/bots/host-tavro-sign-in'

/** This host's name for its signed-out copy when it is a headless Tavro server (`tavro serve`, tavrod),
 *  as `tavro auth login` names it; null on a computer with Tavro's window. */
export function tavroSignInServer(runtime: { servesWithoutWindow(): boolean }): TavroSignInServer {
  return runtime.servesWithoutWindow() ? hostname().slice(0, 256) : null
}
