import { expect, it, vi } from 'vitest'
import { codexAuthenticationFailure } from './codex-authentication-failure'
import { createCodexDispatchEchoes } from '../turns/codex-structured-dispatch-echo'
import {
  readCodexTurnEnd,
  settleCodexSendsInEndedTurn
} from '../turns/codex-structured-turn-end-settlement'

const invalidKey = {
  message:
    'unexpected status 401 Unauthorized: {"code":"INVALID_API_KEY","message":"Invalid API key"}',
  codexErrorInfo: { responseStreamConnectionFailed: { httpStatusCode: 401 } }
}

it('preserves the API key diagnostic while official authentication still requests sign-in', () => {
  expect(codexAuthenticationFailure({ error: invalidKey }, undefined, 'api')).toMatchObject({
    kind: 'providerResponseFailed',
    detail: { text: invalidKey.message }
  })
  expect(
    codexAuthenticationFailure({ error: { codexErrorInfo: 'unauthorized' } }, undefined, 'official')
  ).toMatchObject({ kind: 'notSignedIn' })
  expect(
    codexAuthenticationFailure(
      { error: { ...invalidKey, codexErrorInfo: 'other' } },
      undefined,
      'api'
    )
  ).toBeNull()
})

it.each(['api', 'official'] as const)(
  'settles completed and unopened failed turns with %s authentication',
  (authentication) => {
    const expected = {
      status: 'failed',
      detail: { text: invalidKey.message, audience: 'person' },
      ...(authentication === 'official' ? { notSignedIn: true } : {})
    }
    expect(
      readCodexTurnEnd(
        'turn/completed',
        {
          turn: { id: 'turn', status: 'failed', error: invalidKey }
        },
        authentication
      )
    ).toEqual(expected)
    const session = {
      threadId: 'thread',
      authentication,
      dispatchEchoes: createCodexDispatchEchoes()
    }
    const end = vi.spyOn(session.dispatchEchoes, 'endTurn')
    settleCodexSendsInEndedTurn(session, {
      sessionId: 'session',
      method: 'error',
      params: { threadId: 'thread', turnId: 'turn', error: invalidKey, willRetry: false }
    })
    expect(end).toHaveBeenCalledWith('thread', 'turn', expected)
  }
)
