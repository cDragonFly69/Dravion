import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const original = new URL('../2026-11-29-code-exit-repair/probe-code-exit.ts', import.meta.url)
let script = await readFile(original, 'utf8')
script = script.replace(
  'const fixture = createCodeThemeFixture(process.cwd(), path.resolve(build), temporary)',
  `const baseFixture = createCodeThemeFixture(process.cwd(), path.resolve('out'), temporary)
    const fixture = build.endsWith('.app') ? { ...baseFixture, packaged: true,
      application: path.resolve(build), runtime: path.resolve(build, 'Contents/Resources/code-server-runtime') } : baseFixture`
)
script = script.replace("home: app.getPath('home'),", "home: app.getPath('home'), version: app.getVersion(), application: app.getAppPath(),")
script = `import { seedLegacyBridge } from ${JSON.stringify(new URL('../2026-11-29-code-bridge-builtin/legacy-profile.ts', import.meta.url).href)}\n${script}`
script = `import { verifySaveFlow } from ${JSON.stringify(new URL('./verify-save-flow.ts', import.meta.url).href)}\n${script}`
script = script.replace('const marker = scenario?.startsWith', 'const verifyMigration = seedLegacyBridge(fixture, evidence)\n    const marker = scenario?.startsWith')
assert.ok(script.includes('path: fixture.isolation.isolatedHome'))
script = script.replace('path: fixture.isolation.isolatedHome', 'path: temporary')
script = script.replace("filter({ hasText: 'home' })", 'filter({ hasText: path.basename(temporary) })')
script = script.replaceAll('Contents/MacOS/Dravion', 'Contents/MacOS/Tavro')
script = script.replaceAll("name: 'Dravion', exact: true", "name: 'Tavro', exact: true")
script = script.replaceAll('Dravion Code 工作台', 'Tavro Code 工作台')
script = script.replace('record.ready = true', `record.ready = true
      await expect(frame.getByRole('button', { name: /^Restricted Mode:/ })).toBeVisible()
      record.migration = verifyMigration()`)
script = script.replace('record.cleanQuit = await verifyCleanQuit(page, app)', 'record.saveFlow = await verifySaveFlow(page, app, temporary, evidence)')
script = script.replace(/from (['"])(\.[^'"]+)\1/g, (_whole, _quote, specifier: string) => {
  const url = new URL(`${specifier}${/\.[mc]?[jt]s$/.test(specifier) ? '' : '.ts'}`, original)
  return `from ${JSON.stringify(url.href)}`
})
script = script.replace("from '@stablyai/playwright-test'", `from ${JSON.stringify(import.meta.resolve('@stablyai/playwright-test'))}`)
const { transform } = await import('esbuild')
const built = await transform(script, { loader: 'ts', format: 'esm', target: 'node24' })
await import(`data:text/javascript;base64,${Buffer.from(built.code).toString('base64')}`)
