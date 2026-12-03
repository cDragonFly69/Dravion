import { describe, expect, it } from 'vitest'
import {
  isServeSupervisorLabel,
  LEGACY_SERVE_LAUNCHD_LABEL_PREFIX,
  SERVE_LAUNCHD_LABEL_PREFIX
} from './serve-bundle-coordination'

describe('serve supervisor launchd identity migration', () => {
  it('writes Tavro labels and still recognizes installed Orca services', () => {
    expect(SERVE_LAUNCHD_LABEL_PREFIX).toBe('com.stablyai.tavro.serve')
    expect(isServeSupervisorLabel(`${SERVE_LAUNCHD_LABEL_PREFIX}.0123abcd`)).toBe(true)
    expect(isServeSupervisorLabel(`${LEGACY_SERVE_LAUNCHD_LABEL_PREFIX}.0123abcd`)).toBe(true)
    expect(isServeSupervisorLabel('com.stablyai.other.serve.0123abcd')).toBe(false)
  })
})
