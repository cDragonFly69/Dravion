import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
import * as z from 'zod'
import { listCcSwitchProviders } from '../../../../src/main/cc-switch/cc-switch-provider'
import type { CcSwitchRoute } from '../../../../src/shared/cc-switch/cc-switch-types'

export const root = process.cwd()
export const evidence = path.join(root, 'docs/reports/assets/2026-11-28-live-model-channels')
export const builtApp = path.join(root, '.dravion/live-models')
export const sourceDatabase = path.join(homedir(), '.cc-switch/cc-switch.db')
export const VIEWPORT = { width: 1440, height: 900 }
export const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex')
const ChannelResults = z.object({
  cases: z.array(
    z.object({
      app: z.enum(['claude', 'codex']),
      providerId: z.string(),
      model: z.string(),
      status: z.string().optional(),
      requestSent: z.boolean(),
      selectionVerified: z.boolean().optional(),
      userMessageVerified: z.boolean().optional(),
      answerVisible: z.boolean().optional(),
      turnState: z.string().nullable().optional(),
      outcome: z.string().nullable().optional(),
      working: z.boolean().optional()
    })
  )
})
type ChannelCase = z.infer<typeof ChannelResults>['cases'][number]
export type Candidate = CcSwitchRoute & {
  providerName: string
  available: boolean
  channelPassed: boolean
}
export type Rpc = <T>(method: string, params?: unknown) => Promise<T>

class BotCheckError extends Error {}
export function check(value: unknown, message: string): asserts value {
  if (!value) {
    throw new BotCheckError(message)
  }
}

export function readChannelResults(): ChannelCase[] {
  const parsed = ChannelResults.safeParse(
    JSON.parse(readFileSync(path.join(evidence, 'results.json'), 'utf8'))
  )
  check(parsed.success, 'Existing channel results have an invalid shape')
  return parsed.data.cases
}

export function channelPassed(cases: ChannelCase[], route: CcSwitchRoute): boolean {
  const latest = cases.findLast(
    (item) =>
      item.app === route.app && item.providerId === route.providerId && item.model === route.model
  )
  return (
    latest?.status === 'passed' &&
    latest.requestSent &&
    latest.selectionVerified === true &&
    latest.userMessageVerified === true &&
    latest.answerVisible === true &&
    latest.turnState === 'completed' &&
    latest.outcome === 'success' &&
    latest.working === false
  )
}

export function inventory(): Candidate[] {
  const cases = readChannelResults()
  return (['claude', 'codex'] as const).flatMap((app) =>
    listCcSwitchProviders(app, sourceDatabase)
      .filter((provider) => provider.authentication === 'api')
      .flatMap((provider) =>
        provider.models.map(({ id: model }) => {
          const route = { app, providerId: provider.id, model }
          return {
            ...route,
            providerName: provider.name,
            available: !provider.unavailableReason && !provider.cliUnavailableReason,
            channelPassed: channelPassed(cases, route)
          }
        })
      )
  )
}

export function routeOnly(route: CcSwitchRoute): CcSwitchRoute {
  return {
    app: route.app,
    providerId: route.providerId,
    model: route.model,
    ...(route.effort ? { effort: route.effort } : {})
  }
}

export function assertRoute(
  actual: CcSwitchRoute | null | undefined,
  expected: CcSwitchRoute
): asserts actual is CcSwitchRoute {
  check(
    actual?.app === expected.app &&
      actual.providerId === expected.providerId &&
      actual.model === expected.model,
    'Selected Bot/session route does not match the requested route'
  )
}

export function failureCode(error: unknown): string {
  if (error instanceof BotCheckError) {
    return error.message
  }
  if (error instanceof Error && /^[A-Za-z][A-Za-z0-9]*$/.test(error.name)) {
    return error.name
  }
  return 'UnknownError'
}
