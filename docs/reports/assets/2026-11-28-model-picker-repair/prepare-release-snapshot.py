import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tarfile
import tempfile

root = Path(__file__).resolve().parents[4]
evidence = Path(__file__).resolve().parent
git_dir = Path('/private/tmp/dravion-picker-gate-NBSJ4o/gate.git')
base = 'df7d7a2997a6f2127ef873988b5aed1ec7d014e2'
stage = Path(tempfile.mkdtemp(prefix='dravion-picker-release-', dir='/private/tmp'))
with tempfile.TemporaryFile() as archive:
    subprocess.run(['git', f'--git-dir={git_dir}', 'archive', base], stdout=archive, check=True)
    archive.seek(0)
    with tarfile.open(fileobj=archive) as tree:
        tree.extractall(stage, filter='data')
files = json.loads((evidence / 'change-manifest.json').read_text())
for name in files:
    target = stage / name
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(root / name, target)
for name in ['LICENSE', 'NOTICE']:
    if (root / name).exists():
        shutil.copy2(root / name, stage / name)
os.symlink(root / 'node_modules', stage / 'node_modules')
os.symlink(root / 'src/code-workbench/node_modules', stage / 'src/code-workbench/node_modules')
subprocess.run(['/bin/cp', '-cR', str(root / 'out') + '/.', str(stage / 'out')], check=True)
for source in (root / 'native').glob('*/.build'):
    target = stage / source.relative_to(root)
    target.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['/bin/cp', '-cR', str(source), str(target)], check=True)
for name in ['.dravion/code-server-runtime', '.dravion/landing-home/electron-dist']:
    target = stage / name
    target.parent.mkdir(parents=True, exist_ok=True)
    os.symlink(root / name, target)
(stage / '.git').write_text(f'gitdir: {git_dir}\n')
record = {
    'sourceRoot': str(root), 'snapshotRoot': str(stage), 'baseline': base,
    'reason': 'Freeze the earlier buildable tree while another chat edits WorkBuddy and Doubao.',
    'changes': {name: hashlib.sha256((stage / name).read_bytes()).hexdigest() for name in files},
    'rootIndexSha256': hashlib.sha256((root / '.git/index').read_bytes()).hexdigest(),
    'dependenciesSharedReadOnly': ['node_modules', 'src/code-workbench/node_modules', '.dravion/code-server-runtime'],
}
(evidence / 'release-snapshot.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps(record))
