export const TAVROD_PAIRING_REPAIR_FAILED_CODE = 'tavrod_pairing_repair_failed'

export class TavrodManagedPairingRepairFailedError extends Error {
  readonly code = TAVROD_PAIRING_REPAIR_FAILED_CODE
  constructor(reason: string) {
    super(
      `${TAVROD_PAIRING_REPAIR_FAILED_CODE}: the Tavro server on this host no longer accepts this ` +
        `computer, and Tavro couldn't pair with it again over SSH: ${reason}. Nothing on the host ` +
        `was stopped; its terminals can't be verified until Tavro pairs again. Connect again to retry.`
    )
    this.name = 'TavrodManagedPairingRepairFailedError'
  }
}
