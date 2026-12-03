import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import {
  createPickerNativeHistory,
  ORIGINAL_DRAFT
} from '../2026-11-28-model-picker-repair/picker-electron-runtime'
import { createCodeThemeRuntime } from '../2026-11-28-code-themes-conversations/code-theme-runtime'
import {
  captureConversationIdentity,
  continueDockedConversation
} from '../2026-11-28-code-themes-conversations/code-theme-conversations'
import {
  installFixtureTheme,
  type CodeThemeFixture
} from '../2026-11-28-code-themes-conversations/code-theme-fixture'
import {
  createNativeCodeActions,
  verifyExternalFile
} from '../2026-11-28-code-themes-conversations/code-theme-native'

export async function verifyCodeThemeScenario(
  page: Page,
  fixture: CodeThemeFixture,
  evidence: string,
  record: Record<string, unknown>,
  checks: string[]
) {
  const runtime = await createCodeThemeRuntime(page, fixture.temporary, evidence)
  const source = await createPickerNativeHistory(runtime)
  const project = path.join(fixture.temporary, 'picker-fixture-project')
  const file = path.join(project, 'external-change.ts')
  writeFileSync(file, 'export const externalChange = "BEFORE_EXTERNAL_WRITE";\n')
  const install = installFixtureTheme(fixture, project, evidence)
  const identity = await captureConversationIdentity(runtime, source.tab)
  await runtime.shot('01-collaboration')
  await page.getByRole('button', { name: 'Code 模式', exact: true }).click()
  const actions = createNativeCodeActions(page)
  const palette = async (query: string) => {
    await actions.frame.locator('.command-center').click()
    const picker = actions.frame.locator('.quick-input-widget')
    await expect(picker).toBeVisible()
    await picker.locator('input').fill(`>${query}`)
    await picker.getByRole('option').filter({ hasText: query }).first().click()
  }
  await (
    await page.context().newCDPSession(page)
  ).send('Emulation.setFocusEmulationEnabled', { enabled: true })
  await actions.ready()
  const panel = page.locator('[data-code-native-slot]')
  const nativeView = actions.frame.locator(
    '[id="workbench.view.extension.dravion-chat"] .pane-body'
  )
  await expect(nativeView).toBeVisible()
  await expect(panel).toBeVisible()
  await expect(runtime.editor(source.tab)).toBeVisible()
  await expect(runtime.editor(source.tab)).toHaveText(ORIGINAL_DRAFT)
  record.identity = await identity.assertSame(true)
  await source.assertPreserved()
  await verifyExternalFile(page, file, checks)
  const checkGeometry = async (label: string) => {
    await expect
      .poll(async () => {
        const outer = await panel.boundingBox()
        const native = await nativeView.boundingBox()
        return outer && native
          ? Math.max(
              ...(['x', 'y', 'width', 'height'] as const).map((key) =>
                Math.abs(outer[key] - native[key])
              )
            )
          : Infinity
      })
      .toBeLessThanOrEqual(1)
    const outer = await panel.boundingBox()
    const native = await nativeView.boundingBox()
    assert.ok(outer && native)
    for (const key of ['x', 'y', 'width', 'height'] as const)
      assert.ok(Math.abs(outer[key] - native[key]) <= 1, `${label}: ${key} mismatch`)
    const frameBounds = await page.locator('iframe[title="Dravion Code 工作台"]').boundingBox()
    assert.ok(frameBounds)
    assert.ok(
      outer.x >= frameBounds.x && outer.x + outer.width <= frameBounds.x + frameBounds.width + 1
    )
    record[label] = { outer, native, frame: frameBounds }
  }
  await checkGeometry('defaultGeometry')
  const initialBounds = await panel.boundingBox()
  assert.ok(initialBounds)
  await page.mouse.move(initialBounds.x - 3, initialBounds.y + initialBounds.height / 2)
  await page.mouse.down()
  await page.mouse.move(initialBounds.x - 143, initialBounds.y + initialBounds.height / 2, {
    steps: 12
  })
  await page.mouse.up()
  await expect
    .poll(async () => (await panel.boundingBox())!.width)
    .toBeGreaterThan(initialBounds.width + 100)
  await checkGeometry('resizedGeometry')
  await identity.assertSame(true)
  await runtime.shot('02-native-sidebar-dark')
  await palette('View: Toggle Secondary Side Bar Visibility')
  await expect(panel).toBeHidden()
  await actions.surface.getByRole('button', { name: '智能体会话', exact: true }).click()
  await expect(panel).toBeVisible()
  await identity.assertSame(true)
  await actions.chooseTheme('Solarized Light', install.settings)
  await expect(panel).toBeVisible()
  await expect
    .poll(() =>
      runtime
        .pane(source.tab)
        .locator('[data-native-chat-root]')
        .evaluate((element) => getComputedStyle(element).backgroundColor)
    )
    .toBe('color(srgb 0.933333 0.909804 0.835294)')
  await checkGeometry('lightGeometry')
  await runtime.shot('03-native-sidebar-light')
  await page.setViewportSize({ width: 1100, height: 800 })
  await expect(panel).toBeVisible()
  await checkGeometry('narrowGeometry')
  await runtime.shot('04-native-sidebar-narrow')
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.locator('[data-code-mode-toggle]:visible').click()
  await identity.assertSame(false)
  await page.locator('[data-code-mode-toggle]:visible').click()
  await identity.assertSame(true)
  await expect(runtime.editor(source.tab)).toHaveText(ORIGINAL_DRAFT)
  await runtime.pane(source.tab).getByRole('button', { name: /^模型/ }).click()
  await expect(page.getByRole('group', { name: 'API 供应商与订阅账号', exact: true })).toBeVisible()
  await runtime.shot('05-model-account-menu')
  await page.keyboard.press('Escape')
  await continueDockedConversation(runtime, source.tab, checks)
  await identity.assertEditorRetained(true)
  const sentIdentity = await captureConversationIdentity(runtime, source.tab)
  await runtime.shot('06-conversation-sent')
  const reload = page.waitForEvent('framenavigated', {
    predicate: (child) => child !== page.mainFrame() && child.url().startsWith('http://127.0.0.1:')
  })
  await palette('Developer: Reload Window')
  await reload
  await actions.ready()
  await expect(panel).toBeVisible()
  await sentIdentity.assertSame(true)
  await checkGeometry('reloadGeometry')
  assert.ok(
    (await panel.boundingBox())!.width > initialBounds.width + 100,
    'Native sidebar remembers its resized width after reload'
  )
  await runtime.shot('07-native-reloaded')
  const otherProject = path.join(fixture.temporary, 'other-sidebar-project')
  mkdirSync(otherProject)
  writeFileSync(path.join(otherProject, 'README.md'), '# Isolated project\n')
  for (const root of [otherProject, project]) {
    const current = await actions.surface.locator('[data-code-project-root]').textContent()
    await palette('File: Open Folder')
    const picker = actions.frame.locator('.quick-input-widget')
    await expect(picker.locator('input')).toHaveValue(`${current}/`)
    await picker.locator('input').fill(`${root}/`)
    await picker.getByRole('button', { name: 'Open Folder', exact: true }).click()
    await expect(actions.surface.locator('[data-code-project-root]')).toHaveText(root, {
      timeout: 60000
    })
    await actions.ready()
    await expect(panel).toBeVisible()
  }
  await runtime.activate(source.tab)
  await sentIdentity.assertSame(true)
  await runtime.shot('08-project-reopened')
  await identity.dispose()
  await sentIdentity.dispose()
  const beforeForged = await panel.boundingBox()
  await page.evaluate(() =>
    window.postMessage(
      {
        channel: 'dravion:code-conversation-slot',
        sessionId: document.querySelector('iframe')?.name.replace('dravion-code-', ''),
        slot: { x: 0, y: 0, width: 100, height: 100, visible: true }
      },
      '*'
    )
  )
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())))
  assert.deepEqual(await panel.boundingBox(), beforeForged)
  record.ignoredWrongSourceGeometry = true
  checks.push(
    'Existing conversation is composited exactly inside the native Code extension view; no outer split',
    'Native sidebar hide/reopen, theme, viewport, mode, reload and project changes retain chat state and ownership',
    'Account/model menu remains interactive and the existing journal accepts a second synthetic turn'
  )
  return {
    sourceSessionId: source.sessionId,
    plannedTurns: 2,
    completeScenario: true,
    themeProfile: install.profile,
    themeSettings: install.settings
  }
}
