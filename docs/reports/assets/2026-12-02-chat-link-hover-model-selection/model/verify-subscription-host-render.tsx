import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Window } from 'happy-dom'
import Database from '../../../../../src/main/sqlite/sync-database'
import { createAgentSessionRecordTablesSql } from '../../../../../src/main/native-chat/agent-session-journal/database/journal-database-schema'
import { foundAgentSessionRecord } from '../../../../../src/main/runtime/agent-session/records/agent-session-record-founding'
import { installAgentSessionStoreRows } from '../../../../../src/main/runtime/agent-session/records/agent-session-record-rows'
import { pickAgentSessionOption } from '../../../../../src/main/runtime/agent-session/records/agent-session-record-options'
import {
  sessionCcSwitchSelection,
  applySessionCcSwitchRoute
} from '../../../../../src/main/cc-switch/cc-switch-session-policy'
import { computeAgentSessionPayloadFingerprint } from '../../../../../src/shared/agent-session/lifecycle/operations/agent-session-mutation-envelope'
import { createStructuredAgentSessionOperationId } from '../../../../../src/shared/agent-session/lifecycle/operations/structured-agent-session-mutation'
import type { AgentSessionRecord } from '../../../../../src/shared/agent-session/lifecycle/agent-session-record'
import type { SessionOptionDescriptor } from '../../../../../src/shared/native-chat/input/native-chat-session-options'
import { officialModelCatalogStore } from '../../../../../src/renderer/src/hooks/official-model-catalog-store'
import { NativeChatPickerTrigger } from '../../../../../src/renderer/src/components/native-chat/session/options/controls/NativeChatPickerTrigger'
import { useNativeChatModelEffort } from '../../../../../src/renderer/src/components/native-chat/session/options/controls/use-native-chat-model-effort'
import { Popover } from '../../../../../src/renderer/src/components/ui/popover'
import { TooltipProvider } from '../../../../../src/renderer/src/components/ui/tooltip'

async function main() {
  const temp = mkdtempSync(join(tmpdir(), 'tavro-subscription-render-'))
  const local = new Window()
  Object.defineProperty(globalThis, 'window', { value: local, configurable: true })
  const model = 'gpt-6.1-sol'
  const catalog = { id: model, label: 'GPT-6.1-Sol', reasoningLevels: ['low', 'high'] }
  const api = {
    officialModels: async () => ({
      models: [catalog],
      error: null,
      nextCheckAt: Date.now() + 60000
    })
  }
  Object.assign(local, { api: { ccSwitch: api } })
  await officialModelCatalogStore(window.api.ccSwitch!).ensure('codex', 'openai')
  const binding = (account: string, selected = model) => ({
    route: { app: 'codex' as const, providerId: `account:${account}`, model: selected },
    endpointIdentity: 'a'.repeat(64),
    source: 'official' as const
  })
  const now = Date.now()
  const history = (sessionId: string) =>
    foundAgentSessionRecord(
      {
        sessionId,
        provider: 'codex',
        location: {
          executionHostId: 'local',
          wslDistro: null,
          workspaceId: 'example',
          workspaceKind: 'folder'
        },
        options: { model },
        accountHome: { variable: 'CODEX_HOME', path: temp },
        ccSwitch: binding('personal')
      },
      { claimKeyId: 'demo', now }
    )
  const actual = history('confirmed-history'),
    sourceOnly = history('account-selection-only')
  const path = join(temp, 'sessions.sqlite')
  let db = new Database(path)
  const statements: unknown[] = []
  function Trigger({ record }: { record: AgentSessionRecord }) {
    const route = record.ccSwitch!.route
    const selection = sessionCcSwitchSelection(record)
    const descriptor: SessionOptionDescriptor = {
      id: 'model',
      label: 'Model',
      category: 'model',
      transport: 'agent-session',
      settable: true,
      valueSource: 'reported',
      modelPicked: true,
      kind: {
        type: 'select',
        currentValue: route.model,
        choices: [{ value: model, label: catalog.label }]
      }
    }
    const provider = {
      id: route.providerId,
      name: `${route.providerId.slice(8)}@example.invalid`,
      current: false,
      models: [catalog],
      authentication: 'official' as const
    }
    const { label, summary, trigger } = useNativeChatModelEffort({
      app: 'codex',
      providerId: undefined,
      route,
      provider,
      model: descriptor,
      options: [descriptor],
      selection,
      currentModel: route.model,
      apiProviderRoute: false,
      editingCurrentSource: true,
      t: (_key, fallback) => fallback
    })
    return (
      <TooltipProvider>
        <Popover>
          <NativeChatPickerTrigger
            label={label}
            icon={<span data-fixture-icon="model" />}
            model={trigger}
            tooltipLabel={summary}
            accessibleName={summary}
            disabled={false}
            disabledReason={null}
            dispatched={false}
            triggerRef={{ current: null }}
            onOpen={() => {}}
          />
        </Popover>
      </TooltipProvider>
    )
  }
  const inspect = (step: string, record: AgentSessionRecord, picked: boolean) => {
    const root = local.document.createElement('div')
    root.innerHTML = renderToStaticMarkup(<Trigger record={record} />)
    const button = root.querySelector('button')!
    assert.equal(button.getAttribute('data-model-picked'), String(picked), step)
    assert.equal(!!button.querySelector('[data-model-trigger-name]'), picked, step)
    assert.equal(!!button.querySelector('[data-model-trigger-detail]'), picked, step)
    assert.equal(!!button.querySelector('[data-fixture-icon]'), picked, step)
    const expected =
      record.ccSwitch!.route.model === model ? catalog.label : record.ccSwitch!.route.model
    assert.ok(button.textContent.includes(expected), step)
    statements.push({
      step,
      account: record.ccSwitch!.route.providerId,
      storedModel: record.options?.model,
      hostModelPicked: Boolean(record.modelPicked),
      renderedModelPicked: button.getAttribute('data-model-picked'),
      buttonText: button.textContent,
      hasDetail: !!button.querySelector('[data-model-trigger-detail]'),
      hasChevron: !!button.querySelector('svg')
    })
  }
  const save = (record: AgentSessionRecord) =>
    db
      .prepare('INSERT OR REPLACE INTO agent_session_records(session_id,record_json) VALUES(?,?)')
      .run(record.sessionId, JSON.stringify(record))
  try {
    db.exec(createAgentSessionRecordTablesSql())
    save(actual)
    save(sourceOnly)
    const operationId = createStructuredAgentSessionOperationId(randomUUID, now)
    const fingerprint = computeAgentSessionPayloadFingerprint({
      method: 'agentSession.setOption',
      sessionId: actual.sessionId,
      fields: { key: 'model', value: model }
    })
    db.prepare('INSERT INTO agent_session_operations(operation_key,row_json) VALUES(?,?)').run(
      `desktop\0${operationId}`,
      JSON.stringify({
        callerKey: 'desktop',
        operationId,
        operationTimestamp: now,
        recordedAt: now,
        expiresAt: now + 60000,
        fingerprint,
        outcome: { status: 'succeeded', sessionId: actual.sessionId }
      })
    )
    inspect('Legacy session before its record is installed', actual, false)
    const { records, operations } = installAgentSessionStoreRows(db)
    assert.equal(operations.size, 1)
    inspect(
      'Matching successful historical receipt recovered',
      records.get(actual.sessionId)!,
      true
    )
    const team = applySessionCcSwitchRoute(records.get(sourceOnly.sessionId)!, binding('team'), now)
    inspect('Selecting a subscription account only', team, false)
    const pinned = pickAgentSessionOption(team, {
      sessionId: team.sessionId,
      fence: team.lease.runtimeFence,
      key: 'model',
      value: model,
      models: undefined,
      now
    })
    inspect('Confirmed the currently displayed subscription model', pinned, true)
    const personal = applySessionCcSwitchRoute(pinned, binding('personal'), now)
    inspect('Changed account with the confirmed model', personal, true)
    save(personal)
    db.close()
    db = new Database(path)
    const reopened = installAgentSessionStoreRows(db).records.get(sourceOnly.sessionId)!
    inspect('Closed and reopened the SQLite database', reopened, true)
    inspect(
      'Account route implicitly changed the model',
      applySessionCcSwitchRoute(reopened, binding('team', 'another-model'), now),
      false
    )
    const result = {
      passed: true,
      runtime: 'Node, SQLite and React server renderer; no Electron process or pixel capture',
      sources:
        'Production SQLite installer, route selection and pick transitions, model status hook, trigger markup. Catalog and icon children are synthetic.',
      checks: statements
    }
    writeFileSync(
      join(import.meta.dirname, 'host-render.json'),
      `${JSON.stringify(result, null, 2)}\n`
    )
    console.log('Passed', statements.length, 'SQLite and rendered markup checks')
  } finally {
    db.close()
    await local.happyDOM.close()
    rmSync(temp, { recursive: true, force: true })
  }
}
void main()
