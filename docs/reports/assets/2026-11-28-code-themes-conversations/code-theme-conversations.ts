import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { expect, type Page } from '@stablyai/playwright-test'
import {
  createStructuredAgentSessionOperationId,
  structuredAgentSessionPayloadFingerprint
} from '../../../../src/shared/agent-session/lifecycle/operations/structured-agent-session-mutation'
import {
  messageHistory,
  ORIGINAL_DRAFT,
  type PickerRuntime,
  type PickerTab
} from '../2026-11-28-model-picker-repair/picker-electron-runtime'

export const SECOND_PROMPT = 'Synthetic second turn sent from the Code conversation dock.'
export const FINAL_DRAFT = 'Draft after Code reply; keep this when reopening the project.'

export async function captureConversationIdentity(runtime: PickerRuntime, tab: PickerTab) {
  const saved = await runtime.editor(tab).evaluateHandle((editor, tabId) => {
    type Fiber = { alternate?: Fiber }
    const editorInstance: unknown = Reflect.get(editor, 'editor')
    if (!editorInstance) {
      throw new Error('The visible composer has no Tiptap Editor instance')
    }
    const portal = editor.closest('[data-persistent-workbench]')
    if (!portal) {
      throw new Error('Composer is not inside the persistent portal')
    }
    let owner: Element | null = editor
    let key: string | undefined
    while (owner && !(key = Object.keys(owner).find((name) => name.startsWith('__reactFiber$')))) {
      owner = owner.parentElement
    }
    if (!owner || !key || !Reflect.get(owner, key)) {
      throw new Error('No React host fiber found for the existing composer')
    }
    const fiber = (owner as unknown as Record<string, Fiber>)[key]
    return { editor, editorInstance, portal, owner, key, fiber, tabId }
  }, tab.id)
  const assertIdentity = async (docked: boolean, visible: boolean, checkOwner: boolean) => {
    await (visible
      ? expect(runtime.editor(tab)).toBeVisible()
      : expect(runtime.pane(tab)).toBeHidden())
    const observed = await saved.evaluate(
      ({ editor, editorInstance, portal, owner, key, fiber, tabId }, state) => {
        const pane = document.querySelector(
          `[data-structured-agent-session-overlay-tab-id="${CSS.escape(tabId)}"]`
        )
        const current = state.visible
          ? pane?.querySelector('[data-native-chat-prompt-editor="true"]')
          : null
        let currentOwner = current ?? null
        while (currentOwner && !Reflect.has(currentOwner, key)) {
          currentOwner = currentOwner.parentElement
        }
        const sameOwner = state.visible ? currentOwner === owner : Boolean(pane?.contains(owner))
        const host = state.checkOwner ? owner : current
        const liveFiber = Reflect.get(owner, key)
        return {
          sameComposerDOM: state.visible ? current === editor : null,
          sameEditorInstance: state.visible
            ? Boolean(current && Reflect.get(current, 'editor') === editorInstance)
            : null,
          sameReactHostOwner: state.checkOwner ? sameOwner : null,
          connected: Boolean(host?.isConnected && portal.isConnected && pane?.isConnected),
          sameTab: host?.closest('[data-structured-agent-session-overlay-tab-id]') === pane,
          samePortal: host?.closest('[data-persistent-workbench]') === portal,
          sameReactHostFiber: state.checkOwner
            ? Boolean(liveFiber && [fiber, fiber.alternate].includes(liveFiber))
            : null,
          docked: Boolean(host?.closest('[data-code-conversation-target]')) === state.docked,
          visible: Boolean(host?.checkVisibility() && pane?.checkVisibility()),
          ownerInert: Boolean(host?.closest('[inert]')),
          paneInert: Boolean(pane?.closest('[inert]'))
        }
      },
      { docked, visible, checkOwner }
    )
    const { sameComposerDOM, ...invariants } = observed
    assert.deepEqual(invariants, {
      sameEditorInstance: visible ? true : null,
      sameReactHostOwner: checkOwner ? true : null,
      connected: true,
      sameTab: true,
      samePortal: true,
      sameReactHostFiber: checkOwner ? true : null,
      docked: true,
      visible,
      ownerInert: !visible,
      paneInert: !visible
    })
    return { sameComposerDOM, ...invariants }
  }
  return {
    assertSame: (docked: boolean, visible = true) => assertIdentity(docked, visible, true),
    assertEditorRetained: (docked: boolean) => assertIdentity(docked, true, false),
    dispose: () => saved.dispose()
  }
}

export async function verifyDockTransitions(
  page: Page,
  runtime: PickerRuntime,
  tab: PickerTab,
  identity: Awaited<ReturnType<typeof captureConversationIdentity>>,
  checks: string[]
) {
  const panel = page.locator('[data-code-conversations]')
  const surface = page.locator('[data-code-mode]')
  const before = await panel.boundingBox()
  const seam = await surface.locator('.tab-group-split-resize-handle').first().boundingBox()
  assert.ok(before && seam)
  await page.mouse.move(seam.x + seam.width / 2, seam.y + seam.height * 0.55)
  await page.mouse.down()
  await page.mouse.move(seam.x - 75, seam.y + seam.height * 0.55, { steps: 10 })
  await page.mouse.up()
  await expect
    .poll(async () => Math.abs((await panel.boundingBox())!.width - before.width))
    .toBeGreaterThan(40)
  const transitionIdentity: Record<string, unknown> = { resized: await identity.assertSame(true) }
  await runtime.editor(tab).click()
  await panel.getByRole('button', { name: '收起会话', exact: true }).click()
  await expect(panel).toBeHidden()
  transitionIdentity.collapsed = await identity.assertSame(false, false)
  assert.equal(
    await page.evaluate(() =>
      Boolean(document.activeElement?.closest('[data-native-chat-prompt-editor]'))
    ),
    false
  )
  await page.locator('body').press('x')
  await page.locator('body').press('ControlOrMeta+w')
  await surface.getByRole('button', { name: '智能体会话', exact: true }).click()
  await expect(panel).toBeVisible()
  transitionIdentity.reopened = await identity.assertSame(true)
  assert.equal(
    (await runtime.tabs()).filter(
      (candidate) => candidate.id === tab.id && candidate.sessionId === tab.sessionId
    ).length,
    1
  )
  await expect(runtime.editor(tab)).toHaveText(ORIGINAL_DRAFT)
  await runtime.pane(tab).getByRole('button', { name: /^模型/ }).click()
  const modelDialog = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('group', { name: 'API 供应商与订阅账号', exact: true }) })
  await expect(modelDialog).toBeVisible()
  const collapse = surface.getByRole('button', { name: '智能体会话', exact: true })
  const unobstructed = await collapse.evaluate((button) => {
    const bounds = button.getBoundingClientRect()
    const hit = document.elementFromPoint(
      bounds.left + bounds.width / 2,
      bounds.top + bounds.height / 2
    )
    return hit !== null && (hit === button || button.contains(hit))
  })
  if (!unobstructed) {
    await page.keyboard.press('Escape')
    await expect(modelDialog).toBeHidden()
  }
  await collapse.click()
  await expect(panel).toBeHidden()
  await expect(modelDialog).toBeHidden()
  transitionIdentity.modelCollapsed = await identity.assertSame(false, false)
  await collapse.click()
  await expect(panel).toBeVisible()
  transitionIdentity.modelReopened = await identity.assertSame(true)
  await expect(runtime.editor(tab)).toHaveText(ORIGINAL_DRAFT)
  checks.push(
    'Collapsed conversations are hidden and inert; host-body typing and ControlOrMeta+w preserve the session and draft after reopening'
  )
  await page.locator('[data-code-mode-toggle]:visible').click()
  await expect(surface).toBeHidden()
  transitionIdentity.dravionMode = await identity.assertSame(false)
  await expect(runtime.editor(tab)).toHaveText(ORIGINAL_DRAFT)
  await page.locator('[data-code-mode-toggle]:visible').click()
  await expect(surface).toBeVisible()
  transitionIdentity.codeMode = await identity.assertSame(true)
  checks.push(
    'Resize, collapse/reopen and Dravion/Code mode switches preserve the Tiptap Editor instance, React host owner/fiber and portal; composer DOM reuse is recorded'
  )
  return {
    collapsedTypingPreservedDraft: true,
    collapsedCloseShortcutPreservedSession: true,
    identity: transitionIdentity,
    modelDialogRemoved: true,
    modelDialogCollapse: unobstructed
      ? 'Real top-bar click while open'
      : 'Modal blocked top bar; Escape then collapse, direct modal collapse not covered'
  }
}

export async function continueDockedConversation(
  runtime: PickerRuntime,
  tab: PickerTab,
  checks: string[]
) {
  const sessionId = tab.sessionId
  const previous = await runtime.history(sessionId)
  const before = messageHistory(previous)
  const oldApprovals = new Set(
    previous.items.filter((item) => item.body.kind === 'approval').map((item) => item.itemId)
  )
  await runtime.editor(tab).fill(SECOND_PROMPT)
  await runtime.pane(tab).getByRole('button', { name: '发送', exact: true }).click()
  await expect.poll(async () => (await runtime.history(sessionId)).working).toBe(true)
  await expect
    .poll(
      async () => {
        const history = await runtime.history(sessionId)
        return (
          messageHistory(history).filter((item) =>
            JSON.stringify(item.body).includes('Guest codex reply.')
          ).length === 2 &&
          history.items.some(
            (item) => item.body.kind === 'approval' && !oldApprovals.has(item.itemId)
          )
        )
      },
      { timeout: 45_000 }
    )
    .toBe(true)
  const running = await runtime.history(sessionId)
  const oldIds = new Set(before.map((item) => item.itemId))
  const second = messageHistory(running).filter((item) => !oldIds.has(item.itemId))
  assert.ok(JSON.stringify(second).includes(SECOND_PROMPT))
  const approval = running.items.find(
    (item) => item.body.kind === 'approval' && !oldApprovals.has(item.itemId)
  )
  assert.ok(approval)
  await runtime.shot('03a-docked-running')
  const mutate = async (
    method: string,
    fingerprintMethod: string,
    fields: Record<string, unknown>
  ) => {
    const response = await runtime.rpc<{ ok: boolean }>(method, {
      ...fields,
      envelope: {
        sessionId,
        expectedRuntimeFence: running.fence ?? null,
        clientOperationId: createStructuredAgentSessionOperationId(randomUUID),
        payloadFingerprint: structuredAgentSessionPayloadFingerprint({
          sessionId,
          method: fingerprintMethod,
          fields
        })
      }
    })
    assert.equal(response.ok, true)
  }
  await mutate('agentSession.respondToApproval', 'agentSession.respondTo:approval', {
    itemId: approval.itemId,
    expectedRevision: approval.revision,
    optionId: 'accept'
  })
  await mutate('agentSession.cancel', 'agentSession.cancel', {})
  await expect.poll(async () => (await runtime.history(sessionId)).working).toBe(false)
  const after = messageHistory(await runtime.history(sessionId))
  assert.deepEqual(
    after.filter((item) => oldIds.has(item.itemId)),
    before
  )
  assert.equal(new Set(after.map((item) => item.itemId)).size, after.length)
  await runtime.editor(tab).fill(FINAL_DRAFT)
  checks.push(
    'A second scripted CLI turn sent from the right dock appends distinct messages to the original session'
  )
  return after
}

export async function verifyNewConversation(
  page: Page,
  runtime: PickerRuntime,
  original: PickerTab,
  checks: string[]
) {
  const before = await runtime.tabs()
  await page
    .locator('[data-code-conversations]')
    .getByRole('button', { name: '新标签页', exact: true })
    .click()
  await page.getByRole('combobox').fill('Codex')
  await page
    .getByRole('option', { name: /启动代理.*Codex/ })
    .first()
    .click()
  await expect.poll(async () => (await runtime.tabs()).length).toBe(before.length + 1)
  const created = (await runtime.tabs()).find((tab) => !before.some((row) => row.id === tab.id))
  assert.ok(created)
  assert.notEqual(created.sessionId, original.sessionId)
  await expect(runtime.editor(created)).toBeVisible()
  await expect(runtime.editor(created)).toBeEmpty()
  assert.deepEqual(messageHistory(await runtime.history(created.sessionId)), [])
  await runtime.activate(original)
  await expect(runtime.editor(original)).toHaveText(FINAL_DRAFT)
  checks.push(
    'The existing docked New tab entry creates a separate empty Codex session without losing the original draft'
  )
  return { tabId: created.id, sessionId: created.sessionId }
}
