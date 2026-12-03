import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

// Reuse the existing isolated launch, failure capture and owned-process cleanup verbatim.
const original = new URL(
  '../2026-11-28-code-themes-conversations/verify-code-themes-electron.ts',
  import.meta.url
)
let script = await readFile(original, 'utf8')
script = script.replace(
  "'./code-theme-scenario'",
  JSON.stringify(new URL('./theme-scenario.ts', import.meta.url).href)
)
script = script.replace(/from (['"])(\.[^'"]+)\1/g, (_whole, _quote, specifier: string) => {
  const url = new URL(`${specifier}${/\.[mc]?[jt]s$/.test(specifier) ? '' : '.ts'}`, original)
  return `from ${JSON.stringify(url.href)}`
})
script = script.replaceAll(
  'import.meta.dirname',
  JSON.stringify(fileURLToPath(new URL('.', original)))
)
const { transform } = await import('esbuild')
script = script.replace(
  "from '@stablyai/playwright-test'",
  `from ${JSON.stringify(import.meta.resolve('@stablyai/playwright-test'))}`
)
const built = await transform(script, { loader: 'ts', format: 'esm', target: 'node24' })
await import(
  `data:text/javascript;base64,${Buffer.from(`${built.code}\n//# sourceURL=theme-sync-harness.mjs`).toString('base64')}`
)
