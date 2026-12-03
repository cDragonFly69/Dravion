// One-off maintenance entry for the explicitly approved queued translation.
// Uses the same WorkspaceEngine.stop command as WorkspaceTranslation.request;
// does not start WorkspaceHost, an executor, or an admission timer.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { parseArgs } from 'node:util';
import { WorkspaceDatabase, WorkspaceEngine } from '@dravion/workspace-core';

const { values } = parseArgs({ options: {
  root: { type: 'string' }, translation: { type: 'string' }, assignment: { type: 'string' },
  'created-at': { type: 'string' }, receipt: { type: 'string' },
} });
for (const key of ['root', 'translation', 'assignment', 'created-at', 'receipt']) {
  assert.ok(values[key], `Required: --${key}`);
}
assert.equal(existsSync(values.receipt), false, 'Inspect the existing receipt before retrying');
const installedPrefix = '/Applications/Dravion.app/';
const processes = execFileSync('ps', ['-axo', 'command='], { encoding: 'utf8' });
assert.equal(processes.split('\n').some(row => row.trim().startsWith(installedPrefix)), false,
  'The installed application must finish its normal shutdown first');

const reader = new DatabaseSync(join(values.root, 'workspace.sqlite'), { readOnly: true });
const families = reader.prepare('SELECT DISTINCT family FROM records ORDER BY family').all().map(row => row.family);
reader.close();
const database = new WorkspaceDatabase({ root: values.root, mode: 'open' });
const prohibited = () => { throw new Error('This cancellation entry cannot create or execute work'); };
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
try {
  const engine = new WorkspaceEngine({ database, freeze: prohibited, admit: prohibited });
  const result = database.atomic(() => {
    const work = engine.work(values.assignment);
    assert.equal(work.createdAt, values['created-at']);
    assert.equal(work.binding.details?.translationID, values.translation);
    assert.equal(work.state, 'queued');
    assert.equal(work.callState, 'idle');
    assert.equal(work.result.execution, 'not_started');
    assert.equal(work.stopRequested, false);
    const active = engine.works().filter(item => item.state !== 'settled' || item.callState !== 'idle');
    assert.deepEqual(active.map(item => item.assignmentID), [work.assignmentID]);
    const effectID = 'execute:' + work.currentAttemptId;
    const effects = database.list('work:effect').filter(row => ['pending', 'running', 'unknown'].includes(row.value.state));
    assert.equal(effects.length, 1);
    assert.equal(effects[0].id, effectID);
    assert.equal(effects[0].value.state, 'pending');
    const translationKey = JSON.stringify(['translation', values.translation]);
    const translation = database.record('desktop:object', translationKey);
    assert.ok(translation);
    const original = JSON.parse(translation.value.body);
    assert.equal(original.assignmentID, work.assignmentID);
    assert.equal(original.id, values.translation);
    assert.equal(original.state, 'queued');
    assert.equal(typeof original.original, 'string');

    // Engine-owned ticket/disposition changes are part of normal cancellation.
    // Every other business record, including all messages and the translation,
    // must remain byte-equivalent in value and revision within this transaction.
    const protectedRows = () => families.filter(family => !family.startsWith('engine:'))
      .flatMap(family => database.list(family).filter(row =>
        !(family === 'work:assignment' && row.id === work.assignmentID)
        && !(family === 'work:effect' && row.id === effectID))
        .map(row => [family, row.id, row.revision, row.value]));
    const before = protectedRows(), beforeSHA256 = digest(before), cursor = database.eventCursor();
    const stopped = engine.stop('translation-stop:' + values.translation, work.assignmentID, work.currentAttemptId);
    assert.deepEqual(stopped, { outcome: 'stopped' });
    const afterWork = engine.work(work.assignmentID);
    assert.equal(afterWork.state, 'settled');
    assert.equal(afterWork.callState, 'idle');
    assert.equal(afterWork.result.execution, 'cancelled');
    assert.equal(afterWork.result.outcome, 'cancelled');
    assert.equal(database.record('work:effect', effectID).value.state, 'cancelled');
    assert.deepEqual(database.record('desktop:object', translationKey), translation);
    const after = protectedRows(), afterSHA256 = digest(after);
    assert.equal(afterSHA256, beforeSHA256, 'Unrelated business records changed; cancellation rolled back');
    return {
      status: 'passed', atUTC: new Date().toISOString(), command: 'WorkspaceEngine.stop',
      applicationCommand: 'translation.cancel', commandID: 'translation-stop:' + values.translation,
      translationID: values.translation, assignmentID: work.assignmentID, createdAt: work.createdAt,
      before: { state: work.state, callState: work.callState, execution: work.result.execution, effect: 'pending' },
      after: { state: afterWork.state, callState: afterWork.callState, execution: afterWork.result.execution, effect: 'cancelled' },
      originalRetained: true, translationRecordUnchanged: true,
      originalSHA256: digest(original.original), originalSHA256Encoding: 'JSON.stringify UTF-8',
      protectedRecordCount: before.length,
      protectedRecordsBeforeSHA256: beforeSHA256, protectedRecordsAfterSHA256: afterSHA256,
      protectedRecordsUnchanged: true, usedRealModel: false, directSQLWrites: false,
      exclusiveWriterLease: true, applicationProcessesAbsent: true,
      events: database.events(cursor).map(event => ({ type: event.type, at: event.at })),
    };
  });
  writeFileSync(values.receipt, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(result, null, 2));
} finally {
  database.close();
}
