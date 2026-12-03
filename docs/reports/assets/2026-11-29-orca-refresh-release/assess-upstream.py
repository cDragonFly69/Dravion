"""Dry-run selected upstream commits against an isolated copy of current files."""
import json
from pathlib import Path
import shutil
import subprocess
import tempfile

root = Path.cwd()
evidence = Path(__file__).resolve().parent
state = json.loads((evidence / 'release-state.json').read_text())
scratch = Path(tempfile.mkdtemp(prefix='merge-preview-', dir=state['taskDirectory']))
candidates = json.loads((evidence / 'upstream-candidates.json').read_text())
order = [line.split('\t')[0] for line in (evidence / 'upstream-commits.tsv').read_text().splitlines()][::-1]
candidates.sort(key=lambda commit: order.index(commit['sha']))
files = {f['filename'] for c in candidates for f in c['files']}
for name in files:
    assert name.startswith(('src/', 'config/')) and '..' not in Path(name).parts
    source = root / name
    if source.is_file():
        target = scratch / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)
results = []
patches = evidence / 'upstream-patches'
patches.mkdir(exist_ok=True)
for commit in candidates:
    parts = []
    for file in commit['files']:
        name, patch = file['filename'], file['patch']
        assert patch
        added = patch.startswith('@@ -0,0 ')
        before = '/dev/null' if added else f'a/{name}'
        mode = 'new file mode 100644\n' if added else ''
        parts.append(f'diff --git a/{name} b/{name}\n{mode}--- {before}\n+++ b/{name}\n{patch}\n')
    patch_path = patches / f"{commit['sha']}.patch"
    patch_path.write_text(''.join(parts))
    run = subprocess.run(['git', 'apply', '--check', str(patch_path)], cwd=scratch, text=True, capture_output=True, timeout=30)
    if run.returncode == 0:
        subprocess.run(['git', 'apply', str(patch_path)], cwd=scratch, check=True, capture_output=True, timeout=30)
    results.append({'sha': commit['sha'], 'subject': commit['message'].splitlines()[0],
                    'applies': run.returncode == 0, 'details': run.stderr.strip(),
                    'files': [f['filename'] for f in commit['files']]})
(evidence / 'upstream-apply-check.json').write_text(json.dumps(results, indent=2) + '\n')
for result in results:
    print(result['sha'][:10], result['applies'], result['subject'])
    if result['details']:
        print(result['details'])
