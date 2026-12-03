from pathlib import Path
import difflib
import hashlib
import json

root = Path(__file__).resolve().parents[4]
task = root / '.dravion/antigravity-google-sign-in'
evidence = Path(__file__).resolve().parent
files = json.loads((task / 'source-files.json').read_text())
patch = []
hashes = {}
for name in files:
    prior = task / 'baseline' / name
    current = root / name
    before = prior.read_text() if prior.exists() else ''
    after = current.read_text()
    patch.extend(difflib.unified_diff(before.splitlines(True), after.splitlines(True), fromfile='before/' + name, tofile='after/' + name))
    hashes[name] = {'before': hashlib.sha256(before.encode()).hexdigest() if prior.exists() else None, 'after': hashlib.sha256(after.encode()).hexdigest()}
(evidence / 'source-changes.patch').write_text(''.join(patch))
(evidence / 'source-hashes.json').write_text(json.dumps(hashes, indent=2) + '\n')
print(json.dumps({'files': len(files), 'patchLines': len(patch), 'gitIndexSha256': hashlib.sha256((root / '.git/index').read_bytes()).hexdigest()}))
