import { defineMethod, defineStreamingMethod, type RpcContext } from '../core'
import { rpcCallerOperationKey } from '../callers/rpc-caller-identity'
import {
  getTavroServerSignIn,
  type TavroServerSignIn
} from '../../../tavro-profiles/tavro-server-sign-in'
import {
  TavroAccountSelectOrgParams,
  TavroAccountSignInCompleteParams,
  TavroAccountSignInFlowParams,
  TavroAccountSignInStartParams,
  TavroAccountSignInWaitParams,
  TavroAccountUnsubscribeParams
} from '../../../../shared/rpc-contract/tavro-account-params'

// Per-process counter: same-millisecond subscriptions must not evict each other's cleanup.
let subscriptionSeq = 0

function server(): TavroServerSignIn {
  const installed = getTavroServerSignIn()
  if (!installed) {
    throw new Error('Signing in to Tavro is not available on this host. Update Tavro on it.')
  }
  return installed
}

function flowOwner({ caller }: Pick<RpcContext, 'caller'>): string {
  if (!caller) {
    throw new Error('This client cannot sign this host in.')
  }
  return rpcCallerOperationKey(caller)
}

// `workspace`: anyone who can run commands here could run the sign-in in a terminal anyway.
export const TAVRO_ACCOUNT_METHODS = [
  defineMethod({
    name: 'tavroAccount.status',
    permission: 'workspace',
    params: null,
    handler: async () => server().status()
  }),
  defineMethod({
    name: 'tavroAccount.signIn.start',
    permission: 'workspace',
    params: TavroAccountSignInStartParams,
    handler: async ({ switchAccount, approveInBrowser }, ctx) =>
      server().startSignIn(flowOwner(ctx), switchAccount ? 'switch-account' : 'sign-in', {
        approveInBrowser
      })
  }),
  defineMethod({
    name: 'tavroAccount.signIn.wait',
    permission: 'workspace',
    params: TavroAccountSignInWaitParams,
    handler: async ({ flowId, afterRevision }, ctx) =>
      server().waitSignIn(flowOwner(ctx), flowId, afterRevision, ctx.signal)
  }),
  defineMethod({
    name: 'tavroAccount.signIn.complete',
    permission: 'workspace',
    params: TavroAccountSignInCompleteParams,
    handler: async ({ flowId, code, state, redirectUri }, ctx) =>
      server().completeSignIn(flowOwner(ctx), flowId, { code, state, redirectUri })
  }),
  defineMethod({
    name: 'tavroAccount.signIn.cancel',
    permission: 'workspace',
    params: TavroAccountSignInFlowParams,
    handler: async ({ flowId }, ctx) => server().cancelSignIn(flowOwner(ctx), flowId)
  }),
  defineMethod({
    name: 'tavroAccount.selectOrg',
    permission: 'workspace',
    params: TavroAccountSelectOrgParams,
    handler: async ({ orgId }) => server().selectOrg(orgId)
  }),
  defineMethod({
    name: 'tavroAccount.signOut',
    permission: 'workspace',
    params: null,
    handler: async () => server().signOut()
  }),
  defineStreamingMethod({
    name: 'tavroAccount.subscribe',
    permission: 'workspace',
    params: null,
    handler: async (_params, { runtime, connectionId }, emit) => {
      const account = server()
      await new Promise<void>((resolve) => {
        const unsubscribe = account.onChanged((status) => emit({ type: 'status', status }))
        const subscriptionId = `tavro-account-${connectionId ?? 'inproc'}-${++subscriptionSeq}`
        runtime.registerSubscriptionCleanup(
          subscriptionId,
          () => {
            unsubscribe()
            emit({ type: 'end' })
            resolve()
          },
          connectionId
        )
        emit({ type: 'ready', subscriptionId, status: account.status() })
      })
    }
  }),
  defineMethod({
    name: 'tavroAccount.unsubscribe',
    permission: 'workspace',
    params: TavroAccountUnsubscribeParams,
    handler: async ({ subscriptionId }, { runtime }) => {
      runtime.cleanupSubscription(subscriptionId)
      return { unsubscribed: true }
    }
  })
]
