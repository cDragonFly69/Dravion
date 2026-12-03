import {
  TAVRO_ACCOUNT_APPROVE_IN_BROWSER_RUNTIME_CAPABILITY,
  TAVRO_ACCOUNT_SERVER_SIGN_IN_RUNTIME_CAPABILITY
} from '../../shared/tavro-account-runtime-capabilities'
import {
  isTavroAccountApprovalPrompt,
  type TavroAccountServerStatus,
  type TavroAccountSignInIntent,
  type TavroAccountSignInPrompt,
  type TavroAccountSignInStatus
} from '../../shared/tavro-account-server-sign-in'
import { CallerOwnedSignInFlows } from '../runtime/caller-owned-sign-in-flows'
import { readTavroAccountStorage, toServerStatus } from './tavro-account-server-status'
import { onTavroCloudSessionInvalidated } from './cloud-session/profile-cloud-session-invalidation'
import {
  intentOf,
  runServerSignIn,
  type TavroServerSignInDeps,
  type SignInCode,
  type SignInProvider,
  type SignInResult
} from './tavro-server-sign-in-run'

export type { TavroServerSignInDeps } from './tavro-server-sign-in-run'

const DAILY_REFRESH_MS = 24 * 60 * 60 * 1000
const MAX_ERROR_CHARS = 600

/** Lets a client that can run commands on this host sign its Tavro account in or out.
 * The host makes and keeps the PKCE verifier; the client only relays the one-time code. */
export class TavroServerSignIn {
  private readonly flows: CallerOwnedSignInFlows<
    SignInProvider,
    TavroAccountSignInPrompt,
    SignInCode,
    SignInResult
  >
  private readonly listeners = new Set<(status: TavroAccountServerStatus) => void>()
  private readonly stopInvalidation: () => void
  private dailyRefresh: ReturnType<typeof setInterval> | null = null

  constructor(private readonly deps: TavroServerSignInDeps) {
    this.flows = new CallerOwnedSignInFlows(
      (provider, channel) => runServerSignIn(this.deps, provider, channel, () => this.publish()),
      {
        acceptsPrompt: () => true,
        // An approve-in-browser flow finishes from Tavro Cloud; nothing is pasted into it.
        acceptsCode: (prompt) => prompt !== undefined && !isTavroAccountApprovalPrompt(prompt),
        describeFailure: (message) => ({
          error:
            message.length > MAX_ERROR_CHARS ? `${message.slice(0, MAX_ERROR_CHARS)}…` : message
        }),
        busyMessage: 'Another device is signing this server in. Finish or cancel it there first.',
        // Newest wins: a browser page another device left open never blocks signing in from here.
        supersedes: (running, next) =>
          running.provider.endsWith(':approve') &&
          running.phase === 'waiting' &&
          next.endsWith(':approve')
      }
    )
    const stopInvalidation = onTavroCloudSessionInvalidated(() => this.publish())
    // The desktop window signs out through the account service directly, not through signOut() here.
    const stopSignOutWatch = deps.account.onSignOutStarted?.(() => this.cancelActive())
    this.stopInvalidation = () => {
      stopInvalidation()
      stopSignOutWatch?.()
    }
  }

  status(): TavroAccountServerStatus {
    return toServerStatus(this.deps.account.getAuthStatus(), readTavroAccountStorage())
  }

  onChanged(listener: (status: TavroAccountServerStatus) => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  startSignIn(
    owner: string,
    intent: TavroAccountSignInIntent,
    options: { approveInBrowser?: boolean } = {}
  ): TavroAccountSignInStatus {
    return toWire(this.flows.start(owner, options.approveInBrowser ? `${intent}:approve` : intent))
  }

  async waitSignIn(
    owner: string,
    flowId: string,
    afterRevision: number,
    signal?: AbortSignal
  ): Promise<TavroAccountSignInStatus> {
    return toWire(await this.flows.wait(owner, flowId, afterRevision, signal))
  }

  completeSignIn(owner: string, flowId: string, code: SignInCode): TavroAccountSignInStatus {
    return toWire(this.flows.submitCode(owner, flowId, code))
  }

  async cancelSignIn(owner: string, flowId: string): Promise<TavroAccountSignInStatus> {
    return toWire(await this.flows.cancel(owner, flowId))
  }

  async selectOrg(orgId: string): Promise<TavroAccountServerStatus> {
    const result = await this.deps.account.selectOrg(orgId)
    if (result.status === 'failed') {
      throw new Error(result.error)
    }
    if (result.status !== 'selected') {
      throw new Error('Sign this server in again to change its organization.')
    }
    return this.publish()
  }

  private cancelActive(): void {
    const pending = this.flows.activeFlow()
    if (pending) {
      void this.flows.cancel(pending.owner, pending.flowId)
    }
  }

  async signOut(): Promise<TavroAccountServerStatus> {
    // A sign-in still waiting for its code must not land after the sign-out.
    const pending = this.flows.activeFlow()
    if (pending) {
      await this.flows.cancel(pending.owner, pending.flowId)
    }
    await this.deps.account.signOut()
    console.info('[tavro-account] Signed out')
    return this.publish()
  }

  /** Keeps an idle server's 30-day sliding session alive; a busy one refreshes on demand anyway. */
  startDailyRefresh(): void {
    if (this.dailyRefresh) {
      return
    }
    this.dailyRefresh = setInterval(() => void this.refreshIfSignedIn(), DAILY_REFRESH_MS)
    this.dailyRefresh.unref?.()
  }

  async refreshIfSignedIn(): Promise<void> {
    if (this.deps.account.getAuthStatus().state !== 'connected') {
      return
    }
    const result = await this.deps.account.refreshAuth().catch(() => null)
    if (result?.status === 'reconnect-required') {
      console.info('[tavro-account] Session expired; sign in again')
      this.publish()
    }
  }

  dispose(): void {
    if (this.dailyRefresh) {
      clearInterval(this.dailyRefresh)
      this.dailyRefresh = null
    }
    this.stopInvalidation()
    this.listeners.clear()
  }

  private publish(): TavroAccountServerStatus {
    const status = this.status()
    for (const listener of this.listeners) {
      listener(status)
    }
    return status
  }
}

function toWire(
  status: Omit<TavroAccountSignInStatus, 'provider'> & { provider: SignInProvider }
): TavroAccountSignInStatus {
  return { ...status, provider: intentOf(status.provider) }
}

let installed: TavroServerSignIn | null = null

/** One account per host process; the runtime advertises the capability only once installed. */
export function installTavroServerSignIn(server: TavroServerSignIn | null): void {
  installed?.dispose()
  installed = server
}

export function getTavroServerSignIn(): TavroServerSignIn | null {
  return installed
}

/** Only a host that installed its account sign-in can be signed in by a client. */
export function tavroAccountRuntimeCapabilities(): string[] {
  return installed
    ? [
        TAVRO_ACCOUNT_SERVER_SIGN_IN_RUNTIME_CAPABILITY,
        TAVRO_ACCOUNT_APPROVE_IN_BROWSER_RUNTIME_CAPABILITY
      ]
    : []
}
