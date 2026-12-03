import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { createServer, type ServerResponse } from 'node:http'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { expect, type Locator, type Page } from '@stablyai/playwright-test'

function seedTranslationProvider(home: string, port: number): void {
  const config = path.join(home, '.cc-switch')
  mkdirSync(config)
  const db = new DatabaseSync(path.join(config, 'cc-switch.db'))
  try {
    db.exec(`CREATE TABLE providers (
      id TEXT, app_type TEXT, name TEXT, is_current INTEGER, sort_index INTEGER,
      created_at INTEGER, settings_config TEXT, category TEXT
    )`)
    db.prepare(`INSERT INTO providers VALUES (?, ?, ?, 1, 0, 0, ?, NULL)`).run(
      'fixture',
      'codex',
      '本地测试供应商',
      JSON.stringify({
        auth: { OPENAI_API_KEY: 'synthetic-fixture-key' },
        config: `model = "fixture-primary"\nbase_url = "http://127.0.0.1:${port}/v1"\nwire_api = "chat"`,
        modelCatalog: { models: [{ id: 'fixture-alternative' }, { id: 'fixture-primary' }] }
      })
    )
  } finally {
    db.close()
  }
}

export async function verifyModelCatalogError(
  page: Page,
  section: Locator,
  home: string,
  captureError: () => Promise<void>
): Promise<void> {
  let response: ServerResponse | undefined
  const server = createServer((request, reply) => {
    if (request.method === 'GET' && request.url === '/v1/models') {
      response = reply
    } else {
      reply.writeHead(404).end()
    }
  })
  try {
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject)
      server.listen(0, '127.0.0.1', resolve)
    })
    const address = server.address()
    assert.ok(address && typeof address !== 'string')
    seedTranslationProvider(home, address.port)
    await section.getByRole('combobox', { name: '翻译供应商' }).click()
    await page.getByRole('option', { name: '本地测试供应商' }).click()
    const model = section.getByRole('combobox', { name: '翻译模型' })
    await model.click()
    await expect(page.getByText('正在获取供应商模型…')).toBeVisible()
    await expect.poll(() => response !== undefined).toBe(true)
    assert.ok(response)
    response.writeHead(503).end()
    await expect(page.getByRole('alert').filter({ hasText: 'HTTP 503' })).toBeVisible()
    await captureError()
    await page.getByRole('option', { name: 'fixture-primary' }).click()
    await expect(model).toHaveText('fixture-primary')
    assert.equal(
      await page.evaluate(async () => {
        const { source } = await window.api.nativeChatTranslation!.state()
        return source?.kind === 'cc-switch' ? source.model : null
      }),
      'fixture-primary'
    )
  } finally {
    if (server.listening) {
      server.closeAllConnections()
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()))
      })
    }
  }
}
