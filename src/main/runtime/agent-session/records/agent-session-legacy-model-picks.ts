import { computeAgentSessionPayloadFingerprint } from '../../../../shared/agent-session/lifecycle/operations/agent-session-mutation-envelope'
import type { AgentSessionRecord } from '../../../../shared/agent-session/lifecycle/agent-session-record'
import type Database from '../../../sqlite/sync-database'
import type { AgentSessionStoreState } from './agent-session-store-state'

const MIGRATION = 'legacy_model_pick_receipts_checked'

function modelPickFingerprints(record: AgentSessionRecord, model: string): Set<string> {
  const { sessionId } = record
  const picks = new Set([
    computeAgentSessionPayloadFingerprint({
      method: 'agentSession.setOption',
      sessionId,
      fields: { key: 'model', value: model }
    })
  ])
  const route = record.ccSwitch?.route
  if (route?.model !== model) {
    return picks
  }
  // A chat explicitly opened from a model row fingerprints its source and its chosen model.
  const options = { model, ...(route.effort ? { effort: route.effort } : {}) }
  const selections = record.permissionMode
    ? [options, { ...options, permissionMode: record.permissionMode }]
    : [options]
  for (const selection of selections) {
    picks.add(
      computeAgentSessionPayloadFingerprint({
        method: 'agentSession.create',
        sessionId,
        fields: {
          worktree: `id:${record.location.workspaceId}`,
          agent: record.provider,
          ccSwitchRoute: route,
          optionsMode: 'replace-model-selection',
          options: selection
        }
      })
    )
  }
  return picks
}

/** A recorded model can also come from a CLI report or an account change. */
export function restoreLegacyModelPicks(
  db: Database.Database,
  state: AgentSessionStoreState
): void {
  if (db.prepare('SELECT 1 FROM agent_session_store_meta WHERE key=?').get(MIGRATION)) {
    return
  }
  const expected = new Map<string, Set<string>>()
  const mark = db.prepare(`UPDATE agent_session_records
    SET record_json=json_set(record_json,'$.modelPicked',json('true')) WHERE session_id=?`)
  for (const { fingerprint, outcome } of state.operations.values()) {
    if (outcome.status !== 'succeeded') {
      continue
    }
    const record = state.records.get(outcome.sessionId)
    if (!record?.options?.model || record.modelPicked) {
      continue
    }
    const { sessionId } = record
    let picks = expected.get(sessionId)
    if (!picks) {
      picks = modelPickFingerprints(record, record.options.model)
      expected.set(sessionId, picks)
    }
    if (picks.has(fingerprint)) {
      mark.run(sessionId)
      state.records.set(sessionId, { ...record, modelPicked: true })
    }
  }
  db.prepare('INSERT INTO agent_session_store_meta(key,value) VALUES(?,?)').run(MIGRATION, '1')
}
