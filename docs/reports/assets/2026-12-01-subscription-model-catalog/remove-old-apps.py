"""Remove the two replaced Tavro bundles only after verifying the new installation."""
import json
import plistlib
import runpy
import shutil
import sys
from pathlib import Path

evidence = Path(__file__).resolve().parent
root = evidence.parents[3]
prior = evidence.parent / '2026-11-30-tavro-install-cleanup'
sys.dont_write_bytecode = True
sys.path.insert(0, str(prior))
cleaner = runpy.run_path(str(prior / 'clean.py'))
installer = runpy.run_path(str(prior / 'install.py'))
sha = cleaner['sha']
installed = Path('/Applications/Tavro.app')
receipt = json.loads((evidence / 'package-result.json').read_text())
installation = json.loads((evidence / 'installation.json').read_text())
assert receipt['passed'] and installation['opened'] and installation['replaced']
assert installation['version'] == receipt['version']
installer['verify_copy'](installed, receipt)
assert installer['main_pids'](), 'The newly installed Tavro must be running.'

historical = json.loads((evidence.parent / '2026-12-01-model-picker-fidelity/installation.json').read_text())
candidates = [
    (root / '.dravion/subscription-model-catalog/previous-Tavro.app', installation),
    (root / '.dravion/model-picker-fidelity/previous-Tavro.app', historical),
]
rows = []
for app, previous in candidates:
    assert app == Path(previous['previousBundleRetainedAt'])
    assert app.is_dir() and not app.is_symlink() and app.resolve() == app
    info = plistlib.loads((app / 'Contents/Info.plist').read_bytes())
    assert info['CFBundleIdentifier'] == 'com.stablyai.tavro'
    assert info['CFBundleShortVersionString'] == previous['oldVersion']
    assert previous['oldVersion'] != receipt['version']
    digest = sha(app / 'Contents/Resources/app.asar')
    assert digest == previous['oldAppAsarSha256']
    stat = app.stat()
    rows.append({'path': str(app), 'version': previous['oldVersion'],
                 'appAsarSha256': digest, 'device': stat.st_dev, 'inode': stat.st_ino})

busy = cleaner['open_paths']([row['path'] for row in rows])
assert not busy, f'An old application bundle is still in use: {busy}'
record = {'passed': False, 'installed': str(installed), 'version': receipt['version'],
          'inUse': busy, 'planned': rows, 'removed': []}


def write():
    target = evidence / 'old-app-cleanup.json'
    target.write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n')


write()
for row in rows:
    app = Path(row['path'])
    stat = app.stat()
    assert (stat.st_dev, stat.st_ino) == (row['device'], row['inode'])
    assert app.resolve() == app
    shutil.rmtree(app)
    assert not app.exists()
    record['removed'].append(row['path'])
    write()
installer['verify_copy'](installed, receipt)
record['passed'] = True
write()
print(json.dumps(record, ensure_ascii=False))
