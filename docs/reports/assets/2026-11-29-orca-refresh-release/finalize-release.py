"""Preserve final fingerprints and remove this task's unused temporary Git metadata."""
import datetime
import hashlib
import json
from pathlib import Path
import shutil
import subprocess

root = Path.cwd().resolve()
evidence = Path(__file__).resolve().parent
state = json.loads((evidence / 'release-state.json').read_text())
manifest = json.loads((evidence / 'source-changes.json').read_text())
hash_file = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
product_files = {name: digest for name, digest in manifest['files'].items() if not name.startswith('docs/')}
drift = [name for name, digest in product_files.items() if hash_file(root / name) != digest]
assert not drift, drift
index = hash_file(root / '.git/index')
assert index == state['realIndexSha256']
installed = Path('/Applications/Dravion.app')
receipt = json.loads((evidence / 'installation.json').read_text())
assert hash_file(installed / 'Contents/Resources/app.asar') == receipt['appAsarSha256']
subprocess.run(['codesign', '--verify', '--deep', '--strict', str(installed)], check=True, timeout=60)
task = Path(state['taskDirectory'])
assert task.parent == Path('/private/tmp') and task.name == 'dravion-orca-refresh-MxNBba'
assert task.resolve() == task and not task.is_symlink()
temporary = {'path': str(task), 'removed': False}
if task.exists():
    temporary['allocatedKiB'] = int(subprocess.check_output(['du', '-sk', str(task)], text=True).split()[0])
    usage = subprocess.run(['lsof', '-nP', '+D', str(task)], capture_output=True, text=True, timeout=30)
    if usage.returncode in (0, 1) and not usage.stdout.strip() and not usage.stderr.strip():
        shutil.rmtree(task)
        temporary['removed'] = not task.exists()
    else:
        temporary['retainedReason'] = 'Process use or usage uncertainty'
        temporary['processCheck'] = {'exitCode': usage.returncode, 'stdout': usage.stdout[:4000], 'stderr': usage.stderr[:4000]}
record = {'at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
          'branch': subprocess.check_output(['git', 'branch', '--show-current'], text=True).strip(),
          'realIndexSha256': index, 'indexUnchanged': True, 'productSourcesUnchangedSinceGate': True,
          'productSources': product_files, 'installedAsarSha256': receipt['appAsarSha256'],
          'installedSignatureVerified': True, 'taskTemporaryCleanup': temporary}
(evidence / 'final-inspection.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps({key: value for key, value in record.items() if key != 'productSources'}))
subprocess.run(['python3', str(evidence / 'inventory.py'), 'after'], check=True, timeout=60)
