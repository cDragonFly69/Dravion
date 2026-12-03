import * as z from 'zod'
import { lazyZodSchema } from '../schema/lazy-zod-schema'
import { OptionalString, requiredString } from './rpc-param-primitives'

/** `tavro bot work list`: the work a bot started; from its chat when no bot is named. */
export const BotWorkList = lazyZodSchema(() =>
  z.object({
    botId: OptionalString,
    callerSessionId: OptionalString
  })
)

/** `tavro bot work forget`: the owner said to drop this conversation's work and start fresh. */
export const BotWorkForget = lazyZodSchema(() =>
  z.object({
    callerSessionId: requiredString('Run this from the conversation whose work to forget.')
  })
)

export type BotWorkListParams = z.infer<typeof BotWorkList>

export const BotWorkStatusQuery = lazyZodSchema(() =>
  z.object({ botId: requiredString('Name the bot whose work status to read.') })
)

export type BotWorkStatus = {
  botId: string
  paused: boolean
  configurationBlocked: boolean
  workingHours: { available: boolean; timeZone: string }
}
