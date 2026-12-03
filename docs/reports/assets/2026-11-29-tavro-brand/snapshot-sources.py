import difflib
import hashlib
import json
from pathlib import Path

root = Path(__file__).resolve().parents[4]
evidence = Path(__file__).resolve().parent
work = root / '.dravion/tavro-brand'
baseline = work / 'baseline'
concurrent = json.loads((evidence / 'concurrent-overlap.json').read_text())
concurrent_removals = set(concurrent.get('removedAfterVerifiedBuild', []))
previous = json.loads((evidence / 'source-changes.json').read_text())
previous_rows = {row['path']: row for row in previous['files']}
for removed in previous.get('excludedConcurrentRemovals', []):
    if removed.get('lastRecordedTaskSnapshot'):
        previous_rows.setdefault(removed['path'], removed['lastRecordedTaskSnapshot'])
excluded = []
names = set(json.loads((work / 'source-files.json').read_text()))
names.update(json.loads((work / 'manual-files.json').read_text()))
names.update(str(file.relative_to(baseline)) for file in baseline.rglob('*') if file.is_file())
names.add('config/scripts/desktop-distribution/branding/check-product-brand.mjs')
rows = []
patch = []
for name in sorted(names):
    if name.startswith('src/renderer/public/code-workbench/'):
        continue
    file = root / name
    original = baseline / name
    if not file.is_file():
        if name in concurrent_removals:
            excluded.append({'path': name, 'reason': 'Removed by concurrent work after verified package build', 'lastRecordedTaskSnapshot': previous_rows.get(name)})
            continue
        raise RuntimeError(f'Source file missing: {name}')
    after = file.read_bytes()
    before = original.read_bytes() if original.exists() else b''
    if before == after:
        continue
    digest = lambda data: hashlib.sha256(data).hexdigest()
    rows.append({'path': name, 'beforeSha256': digest(before) if original.exists() else None, 'afterSha256': digest(after)})
    try:
        diff = difflib.unified_diff(before.decode().splitlines(True), after.decode().splitlines(True), fromfile=f'a/{name}', tofile=f'b/{name}')
        patch.extend(diff)
    except UnicodeDecodeError:
        patch.append(f'Binary files a/{name} and b/{name} differ\n')
(work / 'source-files.json').write_text(json.dumps([row['path'] for row in rows], indent=2) + '\n')
format_extensions = {'.ts', '.tsx', '.js', '.jsx', '.cjs', '.mjs', '.json', '.md', '.yaml', '.yml', '.css', '.html'}
(work / 'format-files.json').write_text(json.dumps([row['path'] for row in rows if Path(row['path']).suffix in format_extensions], indent=2) + '\n')
(evidence / 'source-changes.json').write_text(json.dumps({'files': rows, 'excludedConcurrentRemovals': excluded}, indent=2) + '\n')
(evidence / 'source-changes.diff').write_text(''.join(patch))
print(json.dumps({'changedFiles': len(rows), 'diffBytes': (evidence / 'source-changes.diff').stat().st_size}))
