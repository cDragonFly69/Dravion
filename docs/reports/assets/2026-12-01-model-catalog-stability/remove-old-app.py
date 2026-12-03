"""Remove only this installation's replaced app after validating the running replacement."""
import json
import argparse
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
receipt = json.loads((evidence / 'package-result.json').read_text())
parser = argparse.ArgumentParser()
parser.add_argument('--receipt', choices=['installation.json', 'first-installation.json'], default='installation.json')
args = parser.parse_args()
installation = json.loads((evidence / args.receipt).read_text())
current = json.loads((evidence / 'installation.json').read_text())
installed = Path('/Applications/Tavro.app')
assert receipt['passed'] and installation['opened'] and installation['replaced']
assert current['version'] == receipt['version']
installer['verify_copy'](installed, receipt)
assert installer['main_pids'](), 'The newly installed Tavro must be running.'

app = Path(installation['previousBundleRetainedAt'])
assert app.parent == root / '.dravion/model-catalog-stability'
assert app.name.startswith('previous-') and app.name.endswith('.app')
assert app.is_dir() and not app.is_symlink() and app.resolve() == app
info = plistlib.loads((app / 'Contents/Info.plist').read_bytes())
assert info['CFBundleIdentifier'] == 'com.stablyai.tavro'
assert info['CFBundleShortVersionString'] == installation['oldVersion']
assert installation['oldVersion'] != receipt['version']
digest = cleaner['sha'](app / 'Contents/Resources/app.asar')
assert digest == installation['oldAppAsarSha256']
identity = app.stat()
busy = cleaner['open_paths']([str(app)])
assert not busy, f'The replaced application is still in use: {busy}'
record = {'passed': False, 'installed': str(installed), 'version': receipt['version'],
          'oldApp': str(app), 'oldVersion': installation['oldVersion'], 'oldAppAsarSha256': digest,
          'inUse': busy, 'removed': False}
target = evidence / ('first-old-app-cleanup.json' if args.receipt.startswith('first-') else 'old-app-cleanup.json')
target.write_text(json.dumps(record, indent=2) + '\n')
assert (app.stat().st_dev, app.stat().st_ino) == (identity.st_dev, identity.st_ino)
shutil.rmtree(app)
record['removed'] = not app.exists()
installer['verify_copy'](installed, receipt)
record['passed'] = record['removed']
target.write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps(record))
