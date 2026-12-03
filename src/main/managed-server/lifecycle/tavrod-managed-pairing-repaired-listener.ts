let listener: (environmentId: string) => void | Promise<void> = () => {}

export function setManagedTavrodPairingRepairedListener(
  next: (environmentId: string) => void | Promise<void>
): void {
  listener = next
}

export function notifyManagedTavrodPairingRepaired(environmentId: string): void | Promise<void> {
  return listener(environmentId)
}
