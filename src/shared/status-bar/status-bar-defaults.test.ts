import { expect, it } from 'vitest'
import { applyDefaultOnStatusBarItems, migrateStatusBarItems } from './status-bar-defaults'
import { StatusBarItems } from '../rpc-contract/client-ui/client-ui-status-bar-params'

it('restores official CLI quota once and preserves a subsequent saved opt-out', () => {
  const restored = applyDefaultOnStatusBarItems({ statusBarItems: ['codex'] })
  expect(restored.items.filter((item) => item === 'antigravity')).toHaveLength(1)
  expect(restored.flags._antigravityCliUsageStatusBarDefaultAdded).toBe(true)
  const saved = StatusBarItems.parse(['gemini', ...restored.items])
  expect(saved).toContain('antigravity')
  expect(saved).not.toContain('gemini')
  expect(migrateStatusBarItems(saved)).toEqual(saved)
  const reopened = applyDefaultOnStatusBarItems({
    ...restored.flags,
    statusBarItems: saved.filter((item) => item !== 'antigravity')
  })
  expect(reopened.items).not.toContain('antigravity')
  expect(reopened.needsSave).toBe(false)
})
