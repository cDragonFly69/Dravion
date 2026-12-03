"""Record the task diff against snapshots without touching the Git index."""
import difflib
import hashlib
import json
from pathlib import Path

root = Path.cwd()
evidence = Path(__file__).resolve().parent
before_root = root / '.dravion/image-unified-source/before'
initial = json.loads((evidence / 'initial-sources.json').read_text())
paths = sorted(set(initial) | {
    'config/dravion-migration-sources.json',
    'src/renderer/src/components/dravion-tools/ImageStudioModelPicker.tsx',
    'src/renderer/src/components/native-chat/session/options/controls/NativeChatModelCombobox.tsx',
    'docs/requirements.md', 'docs/decisions.md', 'docs/source-provenance.md',
    'docs/milestones/OT-desktop.md'
})
changes, patch = [], []
for relative in paths:
    before_path, after_path = before_root / relative, root / relative
    before = before_path.read_bytes() if before_path.exists() else None
    after = after_path.read_bytes() if after_path.exists() else None
    if relative in initial:
        assert hashlib.sha256(before).hexdigest() == initial[relative], relative
    if before == after:
        continue
    diff = list(difflib.unified_diff(
        before.decode().splitlines(keepends=True) if before else [],
        after.decode().splitlines(keepends=True) if after else [],
        fromfile='a/' + relative if before else '/dev/null',
        tofile='b/' + relative if after else '/dev/null'
    ))
    patch.extend(diff)
    changes.append({
        'path': relative,
        'beforeSha256': hashlib.sha256(before).hexdigest() if before is not None else None,
        'afterSha256': hashlib.sha256(after).hexdigest() if after is not None else None,
        'addedLines': sum(line.startswith('+') and not line.startswith('+++') for line in diff),
        'removedLines': sum(line.startswith('-') and not line.startswith('---') for line in diff)
    })
(evidence / 'source-changes.json').write_text(json.dumps(changes, ensure_ascii=False, indent=2) + '\n')
(evidence / 'task-changes.diff').write_text(''.join(patch))
print(json.dumps(changes, ensure_ascii=False, indent=2))
