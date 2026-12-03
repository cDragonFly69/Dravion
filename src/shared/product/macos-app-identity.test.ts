import { describe, expect, it } from 'vitest'
import {
  MACOS_LEGACY_PRODUCT_BUNDLE_ID,
  MACOS_PRODUCT_BUNDLE_ID,
  isMacProductPreferencesDomain,
  isMacTccResponsibleIdentifier
} from './macos-app-identity'

describe('macOS product bundle identity', () => {
  it('uses a Tavro identity while retaining the legacy Tavro identity for existing registrations', () => {
    expect(MACOS_PRODUCT_BUNDLE_ID).toBe('com.stablyai.tavro')
    expect(MACOS_LEGACY_PRODUCT_BUNDLE_ID).toBe('com.stablyai.orca')
  })

  it('recognizes only the current and legacy product preference domains', () => {
    expect(isMacProductPreferencesDomain('com.stablyai.tavro')).toBe(true)
    expect(isMacProductPreferencesDomain('com.stablyai.tavro.helper')).toBe(true)
    expect(isMacProductPreferencesDomain('com.stablyai.orca')).toBe(true)
    expect(isMacProductPreferencesDomain('com.stablyai.tavro-copy')).toBe(false)
    expect(isMacProductPreferencesDomain('com.github.Electron')).toBe(false)
  })

  it('tracks TCC prompts from current and legacy Tavro app and development identities', () => {
    expect(isMacTccResponsibleIdentifier('com.stablyai.tavro')).toBe(true)
    expect(isMacTccResponsibleIdentifier('com.stablyai.tavro.helper')).toBe(true)
    expect(isMacTccResponsibleIdentifier('com.stablyai.tavro.dev.helper')).toBe(true)
    expect(isMacTccResponsibleIdentifier('com.stablyai.orca.dev.helper')).toBe(true)
    expect(isMacTccResponsibleIdentifier('com.example.other-app')).toBe(false)
  })
})
