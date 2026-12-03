// Read-only comparison after the offline handoff and before the new app first opens.
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { inspectDesktop } from '../../../../packages/workspace-core/src/desktop-import.ts';

const { values } = parseArgs({ options: { root: { type: 'string' }, backup: { type: 'string' }, output: { type: 'string' } } });
if (!values.root || !values.backup || !values.output) throw new Error('--root, --backup and a new --output are required');
const root = resolve(values.root), backup = resolve(values.backup), output = resolve(values.output);
if (output.startsWith(root + '/') || output.startsWith(backup + '/')) throw new Error('Evidence must be outside business data and backups');
const authority = JSON.parse(await readFile(join(root, 'workspace-authority.json'), 'utf8'));
if (authority.authority !== 'workspace' || authority.backup !== backup) throw new Error('The selected backup does not own this migration');
const source = inspectDesktop(join(backup, 'data'));
const database = new DatabaseSync(join(root, 'workspace.sqlite'), { readOnly: true });
const sha = value => createHash('sha256').update(value).digest('hex');
const mismatches = [], families = {};
let check;
try {
  database.exec('BEGIN');
  check = database.prepare('PRAGMA quick_check').get().quick_check;
  const query = database.prepare('SELECT revision, body FROM records WHERE family = ? AND id = ?');
  for (const record of source.records) {
    families[record.family] = (families[record.family] ?? 0) + 1;
    const actual = query.get(record.family, record.id);
    if (!actual || actual.revision !== record.revision || !isDeepStrictEqual(JSON.parse(actual.body), JSON.parse(JSON.stringify(record.value)))) {
      mismatches.push({ family: record.family, identitySHA256: sha(record.id) });
    }
  }
} finally { database.close(); }
const report = { status: check === 'ok' && !mismatches.length ? 'passed' : 'failed', checkedAt: new Date().toISOString(),
  root, backup, authority: authority.authority, workspaceID: authority.workspaceID, readOnly: true,
  originalRecordCount: source.records.length, comparedRecordCount: source.records.length, families,
  importedSummary: source.summary, databaseQuickCheck: check, mismatches,
  privacy: 'Business bodies and identities are compared locally; only counts and mismatch identity hashes are retained.' };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ status: report.status, records: source.records.length, mismatches: mismatches.length, output }));
process.exitCode = report.status === 'passed' ? 0 : 1;
