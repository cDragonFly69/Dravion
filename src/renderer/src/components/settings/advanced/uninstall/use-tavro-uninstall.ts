import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import type {
  TavroUninstallFinishAction,
  TavroUninstallPlan,
  TavroUninstallRunStepArgs,
  TavroUninstallStep
} from '../../../../../../shared/uninstall/tavro-uninstall-types'
import { useMountedRef } from '@/hooks/useMountedRef'
import { translate } from '@/i18n/i18n'
import {
  markTavroUninstallStepFailed,
  mergeTavroUninstallStepResult,
  runTavroUninstallSteps,
  shouldRemoveHookScriptsAfterAgentRetry
} from './tavro-uninstall-plan-state'

export type TavroUninstallPhase = 'idle' | 'running' | 'done'

export type TavroUninstallModel = {
  plan: TavroUninstallPlan | null
  loadFailed: boolean
  phase: TavroUninstallPhase
  runningStep: TavroUninstallStep | null
  /** `step` or `step:id` keys with a retry in flight. */
  retrying: ReadonlySet<string>
  start: () => void
  retry: (args: TavroUninstallRunStepArgs) => void
  reload: () => void
  finish: (action: TavroUninstallFinishAction) => void
}

export function tavroUninstallRetryKey(step: TavroUninstallStep, id?: string): string {
  return id ? `${step}:${id}` : step
}

const failureDetail = (): string =>
  translate('settings.uninstall.stepFailed', 'Tavro could not finish this step.')

/** Loads the plan on mount (the collapsed summary names every part) and drives the step runner. */
export function useTavroUninstall(): TavroUninstallModel {
  const mountedRef = useMountedRef()
  const [plan, setPlan] = useState<TavroUninstallPlan | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [phase, setPhase] = useState<TavroUninstallPhase>('idle')
  const [runningStep, setRunningStep] = useState<TavroUninstallStep | null>(null)
  const [retrying, setRetrying] = useState<ReadonlySet<string>>(() => new Set())
  const planRef = useRef<TavroUninstallPlan | null>(null)

  const applyPlan = useCallback((next: TavroUninstallPlan): void => {
    planRef.current = next
    setPlan(next)
  }, [])

  const reload = useCallback((): void => {
    setLoadFailed(false)
    window.api.tavroUninstall.getPlan().then(
      (next) => {
        if (mountedRef.current) {
          applyPlan(next)
        }
      },
      (error) => {
        console.error('[uninstall] failed to read the uninstall plan:', error)
        if (mountedRef.current) {
          setLoadFailed(true)
        }
      }
    )
  }, [applyPlan, mountedRef])

  useEffect(() => {
    reload()
  }, [reload])

  const start = useCallback((): void => {
    const initial = planRef.current
    if (!initial || phase !== 'idle') {
      return
    }
    setPhase('running')
    void runTavroUninstallSteps(
      initial,
      (args) => window.api.tavroUninstall.runStep(args),
      failureDetail(),
      (next, step) => {
        if (mountedRef.current) {
          applyPlan(next)
          setRunningStep(step)
        }
      }
    ).then(() => {
      if (mountedRef.current) {
        setPhase('done')
      }
    })
  }, [applyPlan, mountedRef, phase])

  const retry = useCallback(
    (args: TavroUninstallRunStepArgs): void => {
      const run = (stepArgs: TavroUninstallRunStepArgs): void => {
        const keys = stepArgs.only?.map((id) => tavroUninstallRetryKey(stepArgs.step, id)) ?? [
          tavroUninstallRetryKey(stepArgs.step)
        ]
        setRetrying((prev) => new Set([...prev, ...keys]))
        const fold = (update: (current: TavroUninstallPlan) => TavroUninstallPlan): void => {
          if (mountedRef.current && planRef.current) {
            // Into the latest plan, since retries can finish out of order.
            applyPlan(update(planRef.current))
          }
        }
        window.api.tavroUninstall
          .runStep(stepArgs)
          .then(
            (next) => {
              fold((current) => mergeTavroUninstallStepResult(current, next, stepArgs))
              // The run kept the scripts for the agent that failed; now nothing uses them.
              if (
                stepArgs.step === 'agent-hooks' &&
                mountedRef.current &&
                planRef.current &&
                shouldRemoveHookScriptsAfterAgentRetry(planRef.current)
              ) {
                run({ step: 'hook-scripts' })
              }
            },
            (error) => {
              console.error(`[uninstall] retry of ${stepArgs.step} failed:`, error)
              fold((current) => markTavroUninstallStepFailed(current, stepArgs, failureDetail()))
            }
          )
          .finally(() => {
            if (mountedRef.current) {
              setRetrying((prev) => new Set([...prev].filter((key) => !keys.includes(key))))
            }
          })
      }
      run(args)
    },
    [applyPlan, mountedRef]
  )

  const finish = useCallback((action: TavroUninstallFinishAction): void => {
    window.api.tavroUninstall.finish(action).catch((error) => {
      console.error(`[uninstall] finish(${action}) failed:`, error)
      toast.error(translate('settings.uninstall.finishFailed', 'Tavro could not do that.'))
    })
  }, [])

  return { plan, loadFailed, phase, runningStep, retrying, start, retry, reload, finish }
}
