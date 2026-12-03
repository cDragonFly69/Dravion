import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const original = new URL('../2026-11-29-code-exit-repair/probe-code-exit.ts', import.meta.url)
let script = await readFile(original, 'utf8')
script = `import { seedLegacyBridge } from ${JSON.stringify(new URL('./legacy-profile.ts', import.meta.url).href)}\n${script}`
script = `import { verifyRestrictedEditing } from ${JSON.stringify(new URL('./restricted-editing.ts', import.meta.url).href)}\n${script}`
script = script.replace(
  'const marker = scenario?.startsWith',
  'const verifyMigration = seedLegacyBridge(fixture, evidence)\n    const marker = scenario?.startsWith'
)
assert.ok(script.includes('path: fixture.isolation.isolatedHome'))
script = script.replace('path: fixture.isolation.isolatedHome', 'path: temporary')
script = script.replace("filter({ hasText: 'home' })", 'filter({ hasText: path.basename(temporary) })')
script = script.replace(
  "record.ready = true",
  `record.ready = true
      await expect(frame.getByRole('button', { name: /^Restricted Mode:/ })).toBeVisible()
      record.restrictedModePreserved = true
      record.migration = verifyMigration()
      await expect(page.locator('[data-code-mode] [role="alert"]')).toHaveCount(0)
      record.editing = await verifyRestrictedEditing(page, app, temporary, evidence)`
)
script = script.replace(/from (['"])(\.[^'"]+)\1/g, (_whole, _quote, specifier: string) => {
  const url = new URL(`${specifier}${/\.[mc]?[jt]s$/.test(specifier) ? '' : '.ts'}`, original)
  return `from ${JSON.stringify(url.href)}`
})
script = script.replace(
  "from '@stablyai/playwright-test'",
  `from ${JSON.stringify(import.meta.resolve('@stablyai/playwright-test'))}`
)
const { transform } = await import('esbuild')
const built = await transform(script, { loader: 'ts', format: 'esm', target: 'node24' })
await import(`data:text/javascript;base64,${Buffer.from(built.code).toString('base64')}`)
