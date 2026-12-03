import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, type Page } from '@stablyai/playwright-test'
import { model, type PickerTab } from './subscription-profile.mts'

export function digest(file: string) {
  return createHash('sha256').update(readFileSync(file)).digest('hex')
}
export async function compiledFiles(page: Page) {
  const manifestFile = 'out/renderer/.vite/manifest.json'
  const manifest: Record<string, { name?: string; file: string }> = JSON.parse(
    readFileSync(manifestFile, 'utf8')
  )
  const entry = Object.values(manifest).find(
    (item) => item.name === 'NativeChatComposer' && item.file.endsWith('.js')
  )
  assert.ok(entry, 'Missing model picker composer chunk')
  const modelChunk = path.join('out/renderer', entry.file)
  const cdp = await page.context().newCDPSession(page)
  try {
    let scriptId: string | undefined
    cdp.on('Debugger.scriptParsed', (script) => {
      if (
        script.url.startsWith('file:') &&
        fileURLToPath(script.url) === path.resolve(modelChunk)
      ) {
        scriptId = script.scriptId
      }
    })
    await cdp.send('Debugger.enable')
    assert.ok(scriptId, 'Loaded model picker renderer chunk')
    const script = await cdp.send('Debugger.getScriptSource', { scriptId })
    assert.ok(script.scriptSource.includes('data-model-trigger-name'))
    assert.equal(createHash('sha256').update(script.scriptSource).digest('hex'), digest(modelChunk))
  } finally {
    await cdp.detach()
  }
  const files = [
    'out/main/index.js',
    'out/preload/index.js',
    'out/renderer/index.html',
    manifestFile,
    modelChunk
  ]
  return Object.fromEntries(files.map((file) => [file, digest(file)]))
}

export function subscriptionControls(p: Page, tab: PickerTab, saved: (filename: string) => string) {
  const pane = p.locator(`[data-structured-agent-session-overlay-tab-id="${tab.id}"]`)
  const composerSource = pane.getByRole('button', { name: /^API/ })
  const trigger = pane.locator('button[data-model-picked]')
  const search = p.getByRole('dialog').getByRole('combobox', { name: /^搜索模型/ })
  const row = p.locator(`[role="option"][data-value="${model.id}"]`)
  const toolbar = pane
    .locator('[data-compact][data-terminal]')
    .filter({ has: p.locator('button[data-model-picked]') })
  const sourceField = p.locator('[data-provider-field]').getByRole('button')
  const openModels = async () => {
    if (!(await search.isVisible())) {
      await trigger.click()
      await expect(search).toBeVisible()
    }
  }
  const closeModels = async () => {
    if (await search.isVisible()) {
      await search.fill('')
      await p.keyboard.press('Escape')
      await expect(search).toBeHidden()
    }
  }
  const visibleSource = async () => {
    if (await composerSource.isVisible()) {
      return composerSource
    }
    await openModels()
    await expect(sourceField).toBeVisible()
    return sourceField
  }
  const readSource = async (email: string, screenshot?: string) => {
    const source = await visibleSource()
    await expect(source).toContainText(email)
    if (screenshot) {
      await p.mouse.move(1, 1)
      await p.screenshot({
        path: saved(`${screenshot}-account.png`),
        caret: 'hide',
        animations: 'disabled'
      })
    }
    await closeModels()
  }
  const read = async (picked: boolean, label = model.displayName) => {
    await expect(trigger).toHaveAttribute('data-model-picked', String(picked))
    await expect(trigger).toContainText(label)
    if (picked) {
      await expect(trigger.locator('[data-model-trigger-name]')).toHaveText(label)
      assert.ok((await trigger.locator('svg').count()) >= 2)
    } else {
      assert.equal(await trigger.locator('svg').count(), 0)
    }
  }
  return {
    pane,
    readSource,
    trigger,
    search,
    row,
    toolbar,
    read,
    activate: async () => {
      await p.locator(`[data-tab-id="${tab.id}"]`).click()
      await expect(pane.locator('[data-native-chat-prompt-editor]')).toBeVisible()
    },
    account: async (email: string) => {
      const source = await visibleSource()
      await source.click()
      const item = p
        .locator('[data-source-client="codex"]')
        .getByRole('button', { name: new RegExp(`^${email.replaceAll('.', '\\.')}(?:$| )`) })
      await expect(item).toBeEnabled()
      await item.click()
      await expect(item).toBeHidden()
      await readSource(email)
    },
    pick: async () => {
      await openModels()
      await search.fill(model.id)
      await expect(row).toHaveCount(1)
      await row.click()
      await p.mouse.move(1, 1)
      await closeModels()
    }
  }
}
