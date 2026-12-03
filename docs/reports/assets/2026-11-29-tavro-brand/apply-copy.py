from pathlib import Path
import difflib
import json
import subprocess

root = Path.cwd()
scratch = root / '.dravion/tavro-brand'
files = json.loads((scratch / 'source-files.json').read_text())
total = 0
for name in files:
    target = root / name
    before = (scratch / 'baseline' / name).read_text()
    after = (scratch / 'proposed' / name).read_text()
    if target.read_text() != before:
        raise RuntimeError(f'File changed since audit: {name}')
    hunks = ''.join(list(difflib.unified_diff(before.splitlines(True), after.splitlines(True), n=3))[2:])
    if not hunks:
        continue
    hunks = '\n'.join('@@' if line.startswith('@@') else line for line in hunks.splitlines()) + '\n'
    patch = f'*** Begin Patch\n*** Update File: {name}\n{hunks}*** End Patch\n'
    result = subprocess.run(['apply_patch'], input=patch, text=True, capture_output=True)
    if result.returncode:
        raise RuntimeError(f'{name}: {result.stderr}\n{result.stdout}')
    total += 1
print(json.dumps({'applied': total}))
