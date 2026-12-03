import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync
} from 'node:fs'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { createNativeCodeActions } from '../2026-11-28-code-themes-conversations/code-theme-native'

type ExtensionPin = {
  id: string
  name: string
  version: string
  archives: Record<string, { size: number; sha256: string }>
}

export const pins: ExtensionPin[] = JSON.parse(
  readFileSync(path.join(process.cwd(), 'config/code-default-extensions.json'), 'utf8')
)

export function seedDefaultArchives(cache: string, archives: string[]) {
  const seeded: string[] = []
  for (const archive of archives) {
    const bytes = readFileSync(path.resolve(archive))
    const hash = createHash('sha256').update(bytes).digest('hex')
    const pin = pins.find((candidate) => candidate.archives['darwin-arm64'].sha256 === hash)
    assert.ok(pin, `The seeded archive is not in the verified default list: ${archive}`)
    assert.equal(bytes.length, pin.archives['darwin-arm64'].size)
    mkdirSync(cache, { recursive: true })
    copyFileSync(path.resolve(archive), path.join(cache, `${hash}.vsix`))
    seeded.push(pin.id)
  }
  return seeded
}

export function seedPreviousDefaults(
  profile: string,
  cache: string,
  cli: (args: string[]) => string
) {
  assert.ok(pins.length > 1, 'The upgrade fixture requires a previous default')
  mkdirSync(profile, { recursive: true })
  writeFileSync(path.join(profile, 'config.yaml'), '{}\n')
  for (const pin of pins.slice(0, -1)) {
    const archive = path.join(cache, `${pin.archives['darwin-arm64'].sha256}.vsix`)
    assert.ok(existsSync(archive), 'Seed the previous default archive for the upgrade fixture')
    cli(['--install-extension', archive, '--vscode-option', 'do-not-include-pack-dependencies'])
  }
  writeFileSync(
    path.join(profile, 'default-extensions.json'),
    JSON.stringify({ version: 1, completed: pins.slice(0, -1).map((pin) => pin.id) })
  )
  return cli(['--list-extensions', '--show-versions'])
}

export function inspectInstalledDefaults(extensions: string, installed: string) {
  for (const pin of pins) {
    assert.ok(installed.split(/\r?\n/).includes(`${pin.id}@${pin.version}`))
  }
  assert.equal(installed.includes('openai.codex-audio'), false)
  return pins.map((pin) => {
    const folder = readdirSync(extensions).find((name) =>
      name.startsWith(`${pin.id}-${pin.version}`)
    )
    assert.ok(folder)
    const manifest = JSON.parse(readFileSync(path.join(extensions, folder, 'package.json'), 'utf8'))
    return {
      id: `${manifest.publisher}.${manifest.name}`,
      version: manifest.version,
      engines: manifest.engines
    }
  })
}

export async function verifyCodexPanel(page: Page, evidence: string) {
  const actions = createNativeCodeActions(page)
  await actions.palette('Manage Workspace Trust')
  await actions.frame.getByRole('button', { name: 'Trust', exact: true }).click()
  await actions.ready()
  await actions.palette('Codex: Open Codex Sidebar')
  let content = ''
  await expect
    .poll(
      async () => {
        const bodies = await Promise.all(
          page.frames().map((frame) => frame.locator('body').innerText({ timeout: 2_000 }))
        )
        content = bodies.find((body) => body.includes('Sign in with ChatGPT')) ?? ''
        return content
      },
      { timeout: 45_000 }
    )
    .toContain('Sign in with ChatGPT')
  await page.screenshot({ path: path.join(evidence, '05-codex-sign-in.png') })
  return { signInRendered: true, loginPerformed: false, modelRequests: 0, content }
}

export async function saveDefaultFailure(page: Page, evidence: string) {
  await page.screenshot({ path: path.join(evidence, 'failure.png') })
  const frames = await Promise.all(
    page.frames().map(async (frame) => ({
      url: frame.url(),
      body: await frame.locator('body').ariaSnapshot()
    }))
  )
  writeFileSync(path.join(evidence, 'failure-ui.json'), JSON.stringify(frames, null, 2))
}
