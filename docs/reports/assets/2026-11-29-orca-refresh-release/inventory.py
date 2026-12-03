"""Inventory Dravion build artifacts and process memory without reading user data."""
import datetime
import json
import os
from pathlib import Path
import plistlib
import shutil
import subprocess
import sys

root = Path.cwd()
evidence = Path(__file__).resolve().parent
phase = sys.argv[1]
assert phase in {'before', 'after'}
skip = {'node_modules', '.git', '.worktrees', 'profiles', 'home', 'user', 'legacy-local-state'}
roots = [root / '.dravion', root / 'dist']
roots += [p for p in Path('/private/tmp').iterdir()
          if p.name.lower().startswith('dravion-') and p.is_dir() and not p.is_symlink()]
apps = [Path('/Applications/Dravion.app')]
for directory in roots:
    if not directory.is_dir() or directory.is_symlink():
        continue
    for folder, names, _ in os.walk(directory):
        names[:] = [name for name in names if name not in skip and not Path(folder, name).is_symlink()]
        for name in list(names):
            if name.endswith('.app'):
                if name in {'Dravion.app', 'Electron.app'}:
                    apps.append(Path(folder, name))
                names.remove(name)

def size(path):
    result = subprocess.run(['du', '-sk', str(path)], capture_output=True, text=True, timeout=60)
    if result.returncode:
        return {'sizeError': result.stderr.strip()}
    return {'allocatedKiB': int(result.stdout.split()[0])}

bundles = []
for app in sorted(set(apps)):
    if not app.exists():
        continue
    row = {'path': str(app), **size(app)}
    try:
        info = plistlib.loads((app / 'Contents/Info.plist').read_bytes())
        row.update(name=info.get('CFBundleName'), bundleId=info.get('CFBundleIdentifier'),
                   version=info.get('CFBundleShortVersionString'), executable=info.get('CFBundleExecutable'))
    except (ValueError, OSError) as error:
        row['identityError'] = str(error)
    bundles.append(row)
processes = subprocess.check_output(['ps', '-axo', 'pid=,ppid=,rss=,comm='], text=True)
rows = []
for line in processes.splitlines():
    fields = line.strip().split(None, 3)
    if len(fields) == 4 and ('Dravion' in fields[3] or 'dravion-' in fields[3]):
        rows.append({'pid': int(fields[0]), 'ppid': int(fields[1]), 'rssKiB': int(fields[2]), 'executable': fields[3]})
storage = shutil.disk_usage(root)
record = {'at': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'bundles': bundles,
          'processes': rows, 'sumRssKiB': sum(p['rssKiB'] for p in rows),
          'disk': {'total': storage.total, 'used': storage.used, 'free': storage.free},
          'sizeNote': 'du allocation and summed RSS can double-count APFS clones/shared memory; disk free is observed separately.'}
(evidence / f'inventory-{phase}.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps({'phase': phase, 'bundles': len(bundles), 'allocatedGiB': round(sum(b.get('allocatedKiB', 0) for b in bundles) / 1024**2, 2),
                  'processes': rows, 'freeGiB': round(storage.free / 1024**3, 2)}))
