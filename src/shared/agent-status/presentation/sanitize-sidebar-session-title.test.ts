import { describe, expect, it } from 'vitest'
import { sanitizeSidebarSessionTitle } from './sanitize-sidebar-session-title'

describe('sanitizeSidebarSessionTitle', () => {
  it('filters internal protocol URIs and raw HTTP/API error titles', () => {
    expect(sanitizeSidebarSessionTitle('codex://threads/thr_abc123')).toBe('')
    expect(sanitizeSidebarSessionTitle('claude://sessions/42')).toBe('')
    expect(sanitizeSidebarSessionTitle('API Error: 500 invalid character')).toBe('')
    expect(sanitizeSidebarSessionTitle('HTTP 502 Bad Gateway')).toBe('')
    expect(sanitizeSidebarSessionTitle('   ')).toBe('')
  })

  it('preserves readable Chinese and English task titles', () => {
    expect(sanitizeSidebarSessionTitle('优化侧边栏层级与交互')).toBe('优化侧边栏层级与交互')
    expect(sanitizeSidebarSessionTitle('Fix effort slider snap-back')).toBe(
      'Fix effort slider snap-back'
    )
    expect(sanitizeSidebarSessionTitle('Debug API error handling in relay')).toBe(
      'Debug API error handling in relay'
    )
  })
})
