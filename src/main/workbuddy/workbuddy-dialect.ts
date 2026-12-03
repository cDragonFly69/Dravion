import { z } from 'zod'
import { MAX_PROVIDER_DIAGNOSTIC_CHARS } from '../../shared/agent-session/failures/agent-session-failure'
import { redactString } from '../../shared/observability/redactor'
import { lazyZodSchema } from '../../shared/schema/lazy-zod-schema'
import type { AcpDialect } from '../acp/acp-dialects/acp-dialect'
import { CODEBUDDY_ACP_DIALECT } from '../acp/acp-dialects/codebuddy-dialect'
import type { PromptResponse } from '../acp/generated/acp-protocol.generated'
import { AcpAgentError, AcpAuthRequiredError, acpErrorDataWords } from '../acp/transport/acp-errors'

const nativeErrorSchema = lazyZodSchema(() =>
  z.object({ code: z.number().int(), message: z.string().min(1), data: z.unknown().optional() })
)
const nativeErrorDataSchema = lazyZodSchema(() =>
  z.object({ category: z.string().optional(), details: z.unknown().optional() })
)

function diagnostic(text: string): string {
  return redactString(text).trim().slice(0, MAX_PROVIDER_DIAGNOSTIC_CHARS)
}

function promptResponseError(response: PromptResponse): AcpAgentError | undefined {
  const raw = response._meta?.['codebuddy.ai/errorMessage']
  if (raw === undefined) {
    return undefined
  }
  if (typeof raw !== 'string' || !raw.trim()) {
    return new AcpAgentError(-32603, 'WorkBuddy returned unreadable error metadata.')
  }
  let decoded: unknown
  try {
    decoded = JSON.parse(raw)
  } catch {
    return new AcpAgentError(-32603, diagnostic(raw))
  }
  const parsed = nativeErrorSchema.safeParse(decoded).data
  if (!parsed) {
    return new AcpAgentError(-32603, diagnostic(raw))
  }
  const data = nativeErrorDataSchema.safeParse(parsed.data).data
  return new AcpAgentError(parsed.code, diagnostic(parsed.message), {
    ...(data?.category ? { category: data.category } : {}),
    ...(typeof data?.details === 'string' ? { details: diagnostic(data.details) } : {})
  })
}

function category(error: AcpAgentError): string | undefined {
  return nativeErrorDataSchema.safeParse(error.data).data?.category
}

function authenticationRequired(error: AcpAgentError): boolean {
  return error instanceof AcpAuthRequiredError || category(error) === 'auth'
}

export const WORKBUDDY_ACP_DIALECT: AcpDialect = {
  ...CODEBUDDY_ACP_DIALECT,
  promptResponseError,
  authenticationRequired,
  promptErrorDetail: (error) => {
    const detail = diagnostic(acpErrorDataWords(error.data) ?? error.message)
    if (authenticationRequired(error)) {
      return `Sign in to WorkBuddy and confirm that this account's plan allows the selected model. ${detail}`
    }
    if (category(error) === 'quota') {
      return `Check your WorkBuddy plan and available quota. ${detail}`
    }
    return detail
  },
  promptFailure: (error) =>
    category(error) === 'quota' ? { stopReason: 'rate_limit' } : undefined,
  failedTurnText: () => 'WorkBuddy ended this turn with an error.'
}
