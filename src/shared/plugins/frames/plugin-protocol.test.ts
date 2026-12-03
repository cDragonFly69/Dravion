import { describe, expect, it } from 'vitest'
import { pluginEvent, readPluginEnvelope } from './plugin-protocol'

describe('Tavro plugin envelope identity', () => {
  it('emits the Tavro field on current envelopes', () => {
    const event = pluginEvent('ready')

    expect(event).toEqual({ tavro: 1, kind: 'evt', event: 'ready', payload: undefined })
  })

  it('accepts the old field only as an input and normalizes it', () => {
    expect(readPluginEnvelope({ orca: 1, kind: 'evt', event: 'ready' })).toEqual({
      tavro: 1,
      kind: 'evt',
      event: 'ready'
    })
  })

  it('does not let a valid legacy field override an invalid current field', () => {
    expect(readPluginEnvelope({ tavro: 2, orca: 1, kind: 'evt', event: 'ready' })).toBeNull()
  })
})
