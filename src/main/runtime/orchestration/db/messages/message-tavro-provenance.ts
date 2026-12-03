import { OrchestrationError } from '../../orchestration-error'
import {
  BOT_ITEM_MAIL_SENDER,
  isBotItemMailSender
} from '../../../../../shared/bots/bot-item-note-runs'

export type TavroAuthoredMail = 'item-mail' | 'bot-request'

/** The sender and payload of mail some caller wrote: it may not pose as Tavro's own item mail or
 *  carry a bot request's field, which make a receiver admit the payload's image paths. */
export function callerMailProvenance(msg: {
  from: string
  payload?: string
  tavroAuthored?: TavroAuthoredMail
}): string | undefined {
  const { from, payload, tavroAuthored } = msg
  if (tavroAuthored === 'item-mail') {
    return payload
  }
  if (isBotItemMailSender(from)) {
    throw new OrchestrationError(
      'invalid_argument',
      `${BOT_ITEM_MAIL_SENDER} is Tavro's own sender.`
    )
  }
  if (tavroAuthored === 'bot-request' || !payload) {
    return payload
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(payload)
  } catch {
    return payload
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !('botRequest' in parsed)) {
    return payload
  }
  return JSON.stringify(
    Object.fromEntries(Object.entries(parsed).filter(([key]) => key !== 'botRequest'))
  )
}
