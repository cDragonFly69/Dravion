import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { expect, type Page } from '@stablyai/playwright-test'

export type AcceptanceRecord = {
  viewport: { width: number; height: number }
  checks: string[]
  requests: { route: string; model: string; prompt: string; format?: string; authorized: boolean }[]
  realModelRequests: number
  secretStorage: string
  packagedApp?: string
  accountButtons?: string[]
  passed?: boolean
  failure?: string
  dom?: string
  processExited?: boolean
  profileRemoved?: boolean
  pageErrors?: string[]
}

export async function verifyImages(
  page: Page,
  origin: string,
  requests: {
    route: string
    model: string
    prompt: string
    format?: string
    authorized: boolean
  }[],
  imageBytes: Buffer,
  ccsFile: string,
  ccsBefore: Buffer,
  screenshot: (name: string) => Promise<void>
): Promise<string[]> {
  const checks: string[] = []
  const rail = (id: string) => page.locator(`[data-app-rail-item="${id}"]`)
  await rail('image-studio').click()
  await page.getByLabel('图片描述', { exact: true }).fill('跨页保留的草稿')
  await rail('knowledge').click()
  await rail('image-studio').click()
  await expect(page.getByLabel('图片描述', { exact: true })).toHaveValue('跨页保留的草稿')
  await page.getByRole('button', { name: 'API 生成', exact: true }).click()
  await page.getByRole('button', { name: '添加 API', exact: true }).click()
  await page.getByLabel('配置名称', { exact: true }).fill('本机生图验收')
  await page.getByLabel('API 基础地址', { exact: true }).fill(`${origin}/manual/v1`)
  await page.getByLabel('API 密钥', { exact: true }).fill('fixture-image-key')
  await page.getByLabel('生图模型 ID', { exact: true }).fill('fixture-image')
  await page.waitForFunction(() => {
    const panel = document.querySelector('[data-slot="sheet-content"]')
    const rect = panel?.getBoundingClientRect()
    return rect && rect.left >= 0 && rect.right <= innerWidth + 1
  })
  await screenshot('api-settings-light')
  await page.getByRole('button', { name: '保存 API', exact: true }).click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  await page.getByRole('button', { name: '编辑 API', exact: true }).click()
  await expect(page.getByLabel('API 密钥', { exact: true })).toHaveValue('')
  await page.getByLabel('配置名称', { exact: true }).fill('本机生图验收 · 编辑')
  await page.getByRole('button', { name: '保存 API', exact: true }).click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  await page.getByLabel('图片描述', { exact: true }).fill('验收图：两张绿色几何纹理')
  await page.getByRole('combobox', { name: '生成张数', exact: true }).click()
  await page.getByRole('option', { name: '2 张', exact: true }).click()
  await page.getByRole('button', { name: '生成', exact: true }).click()
  await page.waitForFunction(async () =>
    (await window.api.dravionTools.imageJobs()).some(
      (job) => job.state === 'completed' && job.images.length === 2
    )
  )
  await page.getByRole('link', { name: '下载', exact: true }).first().waitFor()
  await screenshot('image-api-light')
  const jobs = await page.evaluate(() => window.api.dravionTools.imageJobs())
  const file = await page.evaluate(async (job) => {
    const image = job.images[0]
    return Array.from(
      (await window.api.dravionTools.imageFile(job.id, image.id, image.sha256)).bytes
    )
  }, jobs[0])
  assert.deepEqual(Buffer.from(file), imageBytes)
  assert.equal(requests.length, 2)
  assert.ok(requests.every((r) => r.authorized && r.model === 'fixture-image' && !r.format))
  checks.push(
    'Manual API add/edit with blank key, two real loopback HTTP requests, verified image persistence and file reading'
  )

  await page.getByRole('button', { name: '添加 API', exact: true }).click()
  await page.getByLabel('配置名称', { exact: true }).fill('CC Switch 生图验收')
  await page.getByRole('combobox', { name: 'API 凭据来源', exact: true }).click()
  await page.getByRole('option', { name: /CCS 图像验收/ }).click()
  await page.getByLabel('生图模型 ID', { exact: true }).fill('fixture-ccs-image')
  await page.getByRole('combobox', { name: '图片接口格式', exact: true }).click()
  await page.getByRole('option', { name: 'OpenAI 兼容（base64）', exact: true }).click()
  await page.getByRole('button', { name: '保存 API', exact: true }).click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  await page.getByRole('combobox', { name: '生成张数', exact: true }).click()
  await page.getByRole('option', { name: '1 张', exact: true }).click()
  await page.getByLabel('图片描述', { exact: true }).fill('验收图：CC Switch 凭据来源')
  await page.getByRole('button', { name: '生成', exact: true }).click()
  await page.waitForFunction(async () =>
    (await window.api.dravionTools.imageJobs()).some(
      (job) => job.prompt.includes('CC Switch') && job.state === 'completed'
    )
  )
  assert.ok(
    requests.some(
      (r) =>
        r.authorized &&
        r.route.startsWith('/ccs/') &&
        r.model === 'fixture-ccs-image' &&
        r.format === 'b64_json'
    )
  )
  assert.deepEqual(readFileSync(ccsFile), ccsBefore)
  const profiles = await page.evaluate(() => window.api.dravionTools.imageApiProfiles())
  assert.equal(profiles.length, 2)
  assert.ok(!JSON.stringify(profiles).includes('fixture-image-key'))
  assert.ok(!JSON.stringify(profiles).includes('fixture-ccs-key'))
  checks.push(
    'CC Switch credential reference uses the selected image model and compatible format without modifying the source database'
  )

  await page.getByLabel('图片描述', { exact: true }).fill('FAIL')
  await page.getByRole('button', { name: '生成', exact: true }).click()
  await page.waitForFunction(async () =>
    (await window.api.dravionTools.imageJobs()).some(
      (job) => job.prompt === 'FAIL' && job.state === 'failed'
    )
  )
  await expect(page.getByText(/生图 API 授权失败/).first()).toBeVisible()
  assert.ok(!(await page.locator('body').innerText()).includes('fixture-ccs-key'))
  await page.getByLabel('图片描述', { exact: true }).fill('CANCEL')
  await page.getByRole('button', { name: '生成', exact: true }).click()
  await page.waitForFunction(async () =>
    (await window.api.dravionTools.imageJobs()).some(
      (job) => job.prompt === 'CANCEL' && job.state === 'running'
    )
  )
  await page.getByRole('button', { name: /停止/, exact: false }).last().click()
  await page.waitForFunction(async () =>
    (await window.api.dravionTools.imageJobs()).some(
      (job) => job.prompt === 'CANCEL' && job.state === 'unconfirmed'
    )
  )
  assert.equal(requests.filter((r) => r.prompt === 'CANCEL').length, 1)
  checks.push(
    'HTTP authorization failure stays visible without response secrets; cancellation after dispatch is unconfirmed and is not retried'
  )

  await page.reload()
  await rail('image-studio').click()
  await page.getByRole('button', { name: 'API 生成', exact: true }).click()
  await page.getByRole('combobox', { name: '选择生图 API', exact: true }).click()
  await page.getByRole('option', { name: /本机生图验收/ }).click()
  await page.getByRole('button', { name: '编辑 API', exact: true }).click()
  await page.getByRole('button', { name: '移除 API', exact: true }).click()
  await page.getByRole('button', { name: '确认移除', exact: true }).click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  assert.equal((await page.evaluate(() => window.api.dravionTools.imageApiProfiles())).length, 1)
  assert.equal(
    (await page.evaluate(() => window.api.dravionTools.imageJobs())).filter(
      (job) => job.state === 'completed'
    ).length,
    2
  )
  checks.push(
    'Reload preserves API profiles and image receipts; deleting a configuration retains generated history'
  )
  await page.evaluate(async () => {
    await window.api.settings.set({ theme: 'dark' })
  })
  await page.reload()
  await page.waitForFunction(
    () =>
      document.documentElement.classList.contains('dark') &&
      !document.documentElement.classList.contains('light')
  )
  await rail('image-studio').click()
  await page.getByRole('button', { name: 'API 生成', exact: true }).click()
  await page.getByRole('combobox', { name: '选择生图 API', exact: true }).click()
  await page.getByRole('option', { name: /CC Switch 生图验收/ }).click()
  await page.getByRole('button', { name: /验收图：两张绿色几何纹理/ }).click()
  await page.getByRole('link', { name: '下载', exact: true }).first().waitFor()
  await screenshot('image-api-dark')
  await page.setViewportSize({ width: 860, height: 620 })
  await page.getByRole('img', { name: '图片-2.png', exact: true }).scrollIntoViewIfNeeded()
  const visibleImage = await page
    .getByRole('img', { name: '图片-2.png', exact: true })
    .boundingBox()
  assert.ok(visibleImage && visibleImage.height >= 100)
  await screenshot('image-api-narrow')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  return checks
}
