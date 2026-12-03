/** Shift traditionally forces system browser; the inversion setting instead chooses the other destination when system is already default. */
export function resolveModifierRouting(
  modifierHeld: boolean,
  openLinksInApp: boolean,
  modifierInverts: boolean
): { wantsTavro: boolean; wantsSystemBrowser: boolean } {
  if (!modifierHeld) {
    return { wantsTavro: false, wantsSystemBrowser: false }
  }
  if (!modifierInverts) {
    return { wantsTavro: false, wantsSystemBrowser: true }
  }
  return { wantsTavro: !openLinksInApp, wantsSystemBrowser: openLinksInApp }
}
