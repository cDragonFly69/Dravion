import * as z from 'zod'
import { lazyZodSchema } from '../schema/lazy-zod-schema'
import { assertBotLaunchAgent, BotLaunchSchema, type BotLaunch } from './bot-launch'
import { BotWorkHoursSchema, type BotWorkHours } from './bot-work-hours'

export const BotConfigurationProblemsSchema = lazyZodSchema(() =>
  z.object({ launch: z.literal(true).optional(), workHours: z.literal(true).optional() }).strict()
)

type ConfigurationProblems = z.infer<typeof BotConfigurationProblemsSchema>
type ConfiguredBot = { configurationProblems?: ConfigurationProblems }
type BotExecution = ConfiguredBot & {
  agent: string
  paused: boolean
  launch?: BotLaunch
  workHours?: BotWorkHours
}

export function applyBotExecutionUpdates<T extends BotExecution>(
  bot: T,
  updates: {
    agent?: string
    paused?: boolean
    launch?: BotLaunch | null
    workHours?: BotWorkHours | null
  }
): T {
  const next = {
    ...bot,
    agent: updates.agent ?? bot.agent,
    paused: updates.paused ?? bot.paused
  }
  const changedAgent = next.agent !== bot.agent
  if (updates.launch) {
    next.launch = updates.launch
  } else if (updates.launch === null || changedAgent) {
    delete next.launch
  }
  if (updates.workHours === null) {
    delete next.workHours
  } else if (updates.workHours !== undefined) {
    next.workHours = updates.workHours
  }
  assertBotLaunchAgent(next.agent, next.launch)
  if (botNeedsConfiguration(next)) {
    const problems = { ...next.configurationProblems }
    if (updates.launch !== undefined || changedAgent) {
      delete problems.launch
    }
    if (updates.workHours !== undefined) {
      delete problems.workHours
    }
    next.configurationProblems = problems
    if (!botNeedsConfiguration(next)) {
      delete next.configurationProblems
    }
    if (!next.paused) {
      assertBotConfiguration(next)
    }
  }
  return next
}

export function botNeedsConfiguration(bot: ConfiguredBot): boolean {
  return Boolean(bot.configurationProblems?.launch || bot.configurationProblems?.workHours)
}

export function assertBotConfiguration(bot: ConfiguredBot): void {
  if (botNeedsConfiguration(bot)) {
    throw new Error('Repair this bot’s model selection and working hours in Bot settings first.')
  }
}

/** Keep the bot and pause it when its execution settings are unreadable; never run on defaults. */
export function recoverBotConfiguration(value: unknown): unknown {
  const record = z.record(z.string(), z.unknown()).safeParse(value)
  if (!record.success) {
    return value
  }
  const next = { ...record.data }
  const saved = BotConfigurationProblemsSchema.optional().safeParse(next.configurationProblems)
  const problems: ConfigurationProblems = saved.success
    ? { ...saved.data }
    : { launch: true, workHours: true }
  const launch = BotLaunchSchema.optional().safeParse(next.launch)
  if (!launch.success || (launch.data?.ccSwitch && launch.data.ccSwitch.app !== next.agent)) {
    delete next.launch
    problems.launch = true
  }
  if (!BotWorkHoursSchema.optional().safeParse(next.workHours).success) {
    delete next.workHours
    problems.workHours = true
  }
  return botNeedsConfiguration({ configurationProblems: problems })
    ? { ...next, paused: true, configurationProblems: problems }
    : value
}
