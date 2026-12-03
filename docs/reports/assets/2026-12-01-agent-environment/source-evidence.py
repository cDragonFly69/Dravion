from pathlib import Path
import difflib
import hashlib
import json

root = Path.cwd()
evidence = Path(__file__).resolve().parent
task = root / '.dravion/agent-environment'
files = set(json.loads((task / 'backend-existing-files.json').read_text()))
files.update(json.loads((task / 'renderer-files.json').read_text()))
files.update(str(path.relative_to(root)) for path in (root / 'src/main/agent-environment').glob('*.ts'))
files.update([
    'src/shared/agent-environment/agent-environment-types.ts',
    'src/shared/rpc-contract/host-management/agent-environment-params.ts',
    'src/main/runtime/rpc/methods/host-management/agent-environment.ts',
    'docs/requirements.md',
    'docs/source-provenance.md',
    'docs/milestones/OT-desktop.md',
    'docs/architecture.md',
])
files = sorted(files)
snapshot = []
diff = []
for name in files:
    path = root / name
    baseline = task / 'baseline' / name
    before = baseline.read_bytes() if baseline.exists() else b''
    after = path.read_bytes()
    if before == after:
        continue
    snapshot.append({
        'path': name,
        'beforeSha256': hashlib.sha256(before).hexdigest() if baseline.exists() else None,
        'afterSha256': hashlib.sha256(after).hexdigest(),
    })
    diff.extend(difflib.unified_diff(
        before.decode().splitlines(keepends=True),
        after.decode().splitlines(keepends=True),
        fromfile='a/' + name if baseline.exists() else '/dev/null',
        tofile='b/' + name,
    ))
changed = [entry['path'] for entry in snapshot]
for destination in [task / 'source-files.json', evidence / 'source-files.json']:
    destination.write_text(json.dumps(changed, indent=2) + '\n')
(evidence / 'source-snapshot.json').write_text(json.dumps(snapshot, indent=2) + '\n')
(evidence / 'source-changes.diff').write_text(''.join(diff))
print(json.dumps({'files': len(changed), 'diffLines': len(diff)}))
