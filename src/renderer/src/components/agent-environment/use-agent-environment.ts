import { useEffect, useRef, useState } from 'react'
import type { Translate } from '@/i18n/use-translate'
import { translate as t } from '@/i18n/i18n'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { ensureLocalRuntimeCapabilities } from '@/runtime/hosts/capabilities/local-runtime-capabilities'
import {
  AGENT_ENVIRONMENT_CAPABILITY,
  type AgentEnvironmentAgent,
  type AgentEnvironmentStatus
} from '../../../../shared/agent-environment/agent-environment-types'
import { errorMessage } from '../../../../shared/errors/error-message'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'

const READ_TIMEOUT_MS = 30_000
const CHECK_TIMEOUT_MS = 60_000
const SYSTEM_AUTHORIZATION_TIMEOUT_MS = 180_000

export type EnvironmentOperation = 'loading' | 'checking' | 'applying' | 'restoring'
type EnvironmentState = {
  status: AgentEnvironmentStatus
  pending: EnvironmentOperation | null
  error: string | null
}
type EnvironmentAction =
  | { type: 'loading'; initial?: boolean }
  | { type: 'checking' }
  | { type: 'applying'; reportId: string }
  | { type: 'restoring'; id: string }
type ActionResult = { status?: AgentEnvironmentStatus; error: string | null }

async function environmentCall(
  target: RuntimeClientTarget,
  method: string,
  params: unknown,
  timeoutMs: number,
  t: Translate,
  signal?: AbortSignal
): Promise<AgentEnvironmentStatus> {
  const unsupported = (): Error =>
    new Error(
      t('agentEnvironment.unsupported', 'Update Tavro on this host to use environment checks.')
    )
  if (target.kind === 'local') {
    const capabilities = await ensureLocalRuntimeCapabilities()
    if (capabilities === null) {
      throw new Error(
        t('agentEnvironment.hostUnavailable', 'Could not read this host’s capabilities. Try again.')
      )
    }
    if (!capabilities.includes(AGENT_ENVIRONMENT_CAPABILITY)) {
      throw unsupported()
    }
  }
  const status = await callRuntimeRpc<AgentEnvironmentStatus>(target, method, params, {
    timeoutMs,
    signal,
    wake: true,
    paramsForStatus: (hostStatus) => {
      if (
        target.kind === 'environment' &&
        !hostStatus?.capabilities?.includes(AGENT_ENVIRONMENT_CAPABILITY)
      ) {
        throw unsupported()
      }
      return params
    }
  })
  signal?.throwIfAborted()
  return status
}

async function performEnvironmentAction({
  target,
  agent,
  action,
  t,
  signal,
  onStatus,
  onFailure,
  onChecking
}: {
  target: RuntimeClientTarget
  agent: AgentEnvironmentAgent
  action: EnvironmentAction
  t: Translate
  signal?: AbortSignal
  onStatus?: (status: AgentEnvironmentStatus) => void
  onFailure?: (error: string) => void
  onChecking?: () => void
}): Promise<ActionResult> {
  const readStatus = (): Promise<AgentEnvironmentStatus> =>
    environmentCall(target, 'agentEnvironment.status', { agent }, READ_TIMEOUT_MS, t, signal)
  try {
    if (action.type === 'loading') {
      const cached = await readStatus()
      onStatus?.(cached)
      if (!action.initial || cached.report || cached.reportError) {
        return { status: cached, error: null }
      }
      onChecking?.()
      const status = await environmentCall(
        target,
        'agentEnvironment.check',
        { agent },
        CHECK_TIMEOUT_MS,
        t,
        signal
      )
      return { status, error: null }
    }
    const method = {
      checking: 'agentEnvironment.check',
      applying: 'agentEnvironment.apply',
      restoring: 'agentEnvironment.restore'
    }[action.type]
    const params =
      action.type === 'applying'
        ? { agent, reportId: action.reportId }
        : action.type === 'restoring'
          ? { agent, id: action.id }
          : { agent }
    return {
      status: await environmentCall(
        target,
        method,
        params,
        action.type === 'checking' ? CHECK_TIMEOUT_MS : SYSTEM_AUTHORIZATION_TIMEOUT_MS,
        t,
        signal
      ),
      error: null
    }
  } catch (error) {
    if (action.type !== 'applying' && action.type !== 'restoring') {
      return { error: errorMessage(error) }
    }
    onFailure?.(errorMessage(error))
    try {
      return { status: await readStatus(), error: errorMessage(error) }
    } catch (readError) {
      return {
        error: `${errorMessage(error)} ${t('agentEnvironment.statusRefreshFailed', 'Could not reload the saved recovery state: {{error}}', { error: errorMessage(readError) })}`
      }
    }
  }
}

export function useAgentEnvironment(target: RuntimeClientTarget, agent: AgentEnvironmentAgent) {
  const mounted = useRef(false)
  const busy = useRef(true)
  const [state, setState] = useState<EnvironmentState>({
    status: { report: null, restore: null },
    pending: 'loading',
    error: null
  })

  useEffect(() => {
    const controller = new AbortController()
    mounted.current = true
    busy.current = true
    void performEnvironmentAction({
      target,
      agent,
      action: { type: 'loading', initial: true },
      t,
      signal: controller.signal,
      onStatus: (status) => setState((previous) => ({ ...previous, status })),
      onChecking: () => setState((previous) => ({ ...previous, pending: 'checking' }))
    }).then((result) => {
      if (controller.signal.aborted) {
        return
      }
      busy.current = false
      setState((previous) => ({
        status: result.status ?? previous.status,
        pending: null,
        error: result.error
      }))
    })
    return () => {
      mounted.current = false
      controller.abort()
    }
  }, [agent, target])

  const run = (action: EnvironmentAction): void => {
    if (busy.current) {
      return
    }
    busy.current = true
    setState((previous) => ({ ...previous, pending: action.type, error: null }))
    void performEnvironmentAction({
      target,
      agent,
      action,
      t,
      onFailure: (error) => {
        if (mounted.current) {
          setState((previous) => ({ ...previous, error }))
        }
      }
    }).then((result) => {
      busy.current = false
      if (mounted.current) {
        setState((previous) => ({
          status: result.status ?? previous.status,
          pending: null,
          error: result.error
        }))
      }
    })
  }

  return {
    ...state,
    reload: () => run({ type: 'loading' }),
    check: () => run({ type: 'checking' }),
    apply: () => {
      if (
        state.status.report?.configurable &&
        state.status.report.changes.length > 0 &&
        !state.status.restore
      ) {
        run({ type: 'applying', reportId: state.status.report.id })
      }
    },
    restore: () => {
      if (state.status.restore) {
        run({ type: 'restoring', id: state.status.restore.id })
      }
    }
  }
}
