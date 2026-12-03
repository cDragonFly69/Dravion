// Always report available to prevent plaintext fallback; throw on seal/unseal when the key is unavailable.
import type { SecretStore } from '../../../shared/secure-storage/secret-store'
import { sweepStaleRecordStaging } from './tavrod-secret-key-record'
import {
  tavrodSecretStatePath,
  resolveState,
  type TavrodSecretStorePrepareOptions,
  type StoreState
} from './tavrod-secret-key-resolution'
import { openTavrodSecret, sealTavrodSecret } from './tavrod-secret-sealing'
import { describeTavrodHostKeyGap } from './tavrod-secret-protection-gap'

export type TavrodSecretStore = SecretStore & {
  prepare(options: TavrodSecretStorePrepareOptions): Promise<boolean>
}

export function createTavrodSecretStore(
  log: (message: string) => void = (message) => console.warn(message)
): TavrodSecretStore {
  let state: StoreState = { kind: 'pending' }
  const readyKey = (): Buffer => {
    if (state.kind === 'ready') {
      return state.key
    }
    throw new Error(
      state.kind === 'unavailable'
        ? state.message
        : 'tavrod_secret_store_not_prepared — the headless secret store has not loaded its key yet'
    )
  }
  return {
    isEncryptionAvailable: () => state.kind !== 'plaintext',
    encryptString: (plainText) => sealTavrodSecret(readyKey(), plainText),
    decryptString: (cipher) => openTavrodSecret(readyKey(), cipher),
    describeProtectionGap: () => {
      switch (state.kind) {
        case 'ready':
          return state.gap
        case 'unavailable':
          return state.message
        case 'plaintext':
          return state.reason
        case 'pending':
          return "Tavro's headless server has not loaded its credential key yet."
      }
    },
    describeSealing: () => {
      switch (state.kind) {
        case 'ready':
          return { kind: 'host-key', warning: state.gap ?? describeTavrodHostKeyGap(false) }
        case 'unavailable':
          return { kind: 'none', reason: state.message }
        case 'plaintext':
          return { kind: 'none', reason: state.reason }
        case 'pending':
          return {
            kind: 'none',
            reason: "Tavro's headless server has not loaded its credential key yet."
          }
      }
    },
    async prepare(next) {
      sweepStaleRecordStaging(tavrodSecretStatePath(next))
      state = await resolveState(next, log)
      return state.kind === 'ready'
    }
  }
}
