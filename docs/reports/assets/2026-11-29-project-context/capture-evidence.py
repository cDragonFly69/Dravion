"""Save this task's diff against its original snapshots without touching the real Git index."""
import difflib
import hashlib
import json
from pathlib import Path

root = Path.cwd()
evidence = Path(__file__).resolve().parent
baseline = root / '.dravion/project-context/baseline'
before_hashes = json.loads((baseline / 'manifest.json').read_text())
files = set(before_hashes)
for name in ['backend-files.json', 'renderer-files.json']:
    files.update(json.loads((root / '.dravion/project-context' / name).read_text()))
files.add('docs/reports/2026-11-29-project-context.md')


def digest(data):
    return hashlib.sha256(data).hexdigest()


records = []
patches = []
for name in sorted(files):
    before_path = baseline / name
    after_path = root / name
    before = before_path.read_bytes() if before_path.exists() else b''
    after = after_path.read_bytes() if after_path.exists() else b''
    if name in before_hashes:
        assert digest(before) == before_hashes[name], f'Original snapshot changed: {name}'
    if before == after:
        continue
    records.append({
        'path': name,
        'beforeSha256': digest(before) if before_path.exists() else None,
        'afterSha256': digest(after) if after_path.exists() else None,
    })
    patches.extend(difflib.unified_diff(
        before.decode().splitlines(keepends=True),
        after.decode().splitlines(keepends=True),
        fromfile=f'a/{name}' if before_path.exists() else '/dev/null',
        tofile=f'b/{name}' if after_path.exists() else '/dev/null',
    ))

index = digest((root / '.git/index').read_bytes())
assert index == 'a4481fa8527a5433a54ad68da75f946ffefe77f57ffb30c92cc34f13ece64bc0'
(evidence / 'source-changes.diff').write_text(''.join(patches))
(evidence / 'source-changes.json').write_text(json.dumps({
    'baseline': 'Snapshots captured before this task; not the repository migration diff.',
    'realGitIndexUnchanged': True,
    'realGitIndexSha256': index,
    'files': records,
}, indent=2) + '\n')
print(json.dumps({'changedFiles': len(records), 'realGitIndexUnchanged': True}))
