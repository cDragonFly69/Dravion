import { describe, expect, it } from 'vitest'
import { acpPromptResponseEnding } from '../acp/turns/acp-prompt-failure'
import { WORKBUDDY_ACP_DIALECT } from './workbuddy-dialect'

function ending(error: string) {
  return acpPromptResponseEnding(
    WORKBUDDY_ACP_DIALECT,
    { stopReason: 'refusal', _meta: { 'codebuddy.ai/errorMessage': error } },
    1,
    false
  )
}

describe('WorkBuddy native prompt errors', () => {
  it('retains refusals as failures and recognizes only explicit authentication and quota categories', () => {
    expect(
      ending(
        JSON.stringify({
          code: -32000,
          message: 'Authentication required',
          data: { category: 'auth', details: 'Account session expired.' }
        })
      )
    ).toMatchObject({
      stopReason: 'error',
      notSignedIn: true,
      failureDetail:
        "Sign in to WorkBuddy and confirm that this account's plan allows the selected model. Account session expired."
    })
    expect(
      ending(
        JSON.stringify({
          code: -32603,
          message: 'Request rejected',
          data: { category: 'quota', details: 'Monthly quota exhausted.' }
        })
      )
    ).toMatchObject({
      stopReason: 'rate_limit',
      notSignedIn: false,
      failureDetail: 'Check your WorkBuddy plan and available quota. Monthly quota exhausted.'
    })
    for (const category of ['internal', 'unknown-category']) {
      expect(
        ending(
          JSON.stringify({
            code: -32603,
            message: 'Internal error',
            data: { category, details: 'EPERM: mkdir failed.' }
          })
        )
      ).toMatchObject({
        stopReason: 'error',
        notSignedIn: false,
        failureDetail: 'EPERM: mkdir failed.'
      })
    }
    expect(ending('Malformed auth metadata')).toMatchObject({
      stopReason: 'error',
      notSignedIn: false,
      failureDetail: 'Malformed auth metadata'
    })
    expect(ending(JSON.stringify(['auth', 'not an error object']))).toMatchObject({
      stopReason: 'error',
      notSignedIn: false
    })
  })

  it('redacts credentials in parsed and malformed native diagnostics', () => {
    for (const error of [
      'Request failed: token=synthetic-secret-value',
      JSON.stringify({
        code: -32603,
        message: 'Request failed',
        data: { category: 'internal', details: 'Request failed: token=synthetic-secret-value' }
      })
    ]) {
      const result = ending(error)
      expect(result.stopReason).toBe('error')
      expect(result.failureDetail).toContain('Request failed')
      expect(result.failureDetail).not.toContain('synthetic-secret-value')
    }
  })
})
