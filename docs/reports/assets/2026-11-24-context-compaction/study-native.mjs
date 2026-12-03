import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import * as asar from '@electron/asar';

const root = resolve(import.meta.dirname, '../../../..');
const work = join(root, '.build/context-compaction/reference');
mkdirSync(work, { recursive: true });
const hash = data => createHash('sha256').update(data).digest('hex');
const applications = [
  ['codex', '/Applications/ChatGPT.app/Contents/Resources/app.asar'],
  ['claude', '/Applications/Claude.app/Contents/Resources/app.asar'],
  ['claude-ion', '/Applications/Claude.app/Contents/Resources/ion-dist.asar'],
];
const findings = { date: '2026-11-24', localOnly: true, executedApplications: false, readUserData: false,
  privateSourceCopiedToProduct: false, applications: [], runs: [], sources: [] };
const terms = ['contextCompaction', 'context_compaction', 'thread/compact/start', 'compact_boundary',
  'auto_compact', 'autoCompact', 'compaction', 'compacting', 'CLAUDE_AUTOCOMPACT'];
function record() { writeFileSync(join(import.meta.dirname, 'native-study.json'), JSON.stringify(findings, null, 2) + '\n'); }
function run(label, command, args) {
  const started = Date.now();
  const result = spawnSync(command, args, { cwd: root, timeout: 60000, maxBuffer: 64 * 1024 * 1024 });
  writeFileSync(join(work, label + '.out'), result.stdout ?? '');
  writeFileSync(join(work, label + '.err'), result.stderr ?? '');
  const entry = { label, command: [command, ...args], exitCode: result.status, error: result.error?.message,
    seconds: (Date.now() - started) / 1000, stdoutSHA256: hash(result.stdout ?? ''), stdoutBytes: result.stdout?.length ?? 0 };
  findings.runs.push(entry); record();
  return result;
}
for (const [name, archive] of applications) {
  const bytes = readFileSync(archive);
  const subject = { name, archive, sha256: hash(bytes), bytes: bytes.length, matches: [] };
  findings.applications.push(subject);
  const inspection = run('rea-' + name, '/opt/homebrew/bin/rea', ['inspect-artifact', archive,
    '--integrity-policy', 'record-and-continue', '--format', 'json']);
  if (inspection.status !== 0) throw new Error('REA inspection failed: ' + name);
  const output = JSON.parse(inspection.stdout.toString());
  subject.reaSummary = { keys: Object.keys(output), evidenceId: output.evidence_id, coverage: output.coverage,
    limitations: output.limitations };
  for (const path of asar.listPackage(archive).map(path => path.replace(/^\//, ''))) {
    if (!path.endsWith('.js') || path.includes('node_modules/')) continue;
    const entry = asar.statFile(archive, path);
    if (entry.size > 16000000 || entry.unpacked) continue;
    const source = asar.extractFile(archive, path), text = source.toString('utf8');
    const matches = terms.flatMap(term => {
      const offsets = []; let offset = -1;
      while ((offset = text.indexOf(term, offset + 1)) !== -1 && offsets.length < 12) offsets.push(offset);
      return offsets.length ? [{ term, offsets }] : [];
    });
    if (!matches.length) continue;
    const actual = hash(source), declared = entry.integrity?.hash;
    if (declared && declared !== actual) throw new Error('Selected source integrity mismatch: ' + path);
    const selected = { name, path, sha256: actual, declaredIntegrityVerified: declared === actual, bytes: source.length, matches };
    subject.matches.push(selected);
    const filename = name + '-' + subject.matches.length + '.js';
    writeFileSync(join(work, filename), source);
    selected.privateFile = join(work, filename);
  }
  record();
}
console.log(JSON.stringify(findings.applications.map(a => ({ name: a.name, sha256: a.sha256, matches: a.matches })), null, 2));
