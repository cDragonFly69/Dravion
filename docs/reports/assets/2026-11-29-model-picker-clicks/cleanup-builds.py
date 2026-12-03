"""Remove this task's verified installation copies after replacing the application."""
import hashlib
import json
import plistlib
import shutil
import subprocess
from pathlib import Path

root = Path.cwd()
evidence = Path(__file__).resolve().parent
receipt = json.loads((evidence / 'installation.json').read_text())
assert receipt['installed']
installed = Path(receipt['app'])
digest = lambda app: hashlib.sha256((app / 'Contents/Resources/app.asar').read_bytes()).hexdigest()
assert digest(installed) == receipt['appAsarSha256']
assert json.loads((evidence / 'packaged/result.json').read_text())['passed']
copies = [
    (root / '.dravion/model-picker-clicks/package/mac-arm64/Tavro.app', receipt['appAsarSha256']),
    (root / '.dravion/model-picker-clicks/previous-Tavro.app', receipt['previousAsarSha256'])
]
processes = subprocess.run(['/bin/ps', '-axo', 'command='], check=True, capture_output=True, text=True).stdout
executables = subprocess.run(['/bin/ps', '-axo', 'pid=,comm='], check=True, capture_output=True, text=True).stdout
main = str(installed / 'Contents/MacOS/Tavro')
running = [int(row[0]) for line in executables.splitlines()
           if len(row := line.split(maxsplit=1)) == 2 and row[1] == main]
assert running, 'The installed Tavro must be running before its backup is removed'
version = plistlib.loads((installed / 'Contents/Info.plist').read_bytes())['CFBundleShortVersionString']
assert version == receipt['version']
removed = []
for app, expected in copies:
    assert app.is_dir() and not app.is_symlink()
    assert digest(app) == expected
    assert str(app) not in processes, 'Do not remove a running application'
    size = int(subprocess.run(['/usr/bin/du', '-sk', str(app)], check=True, capture_output=True, text=True).stdout.split()[0]) * 1024
    shutil.rmtree(app)
    removed.append({'path': str(app), 'allocatedBytesBeforeRemoval': size, 'removed': not app.exists()})
record = {'removed': removed, 'installedApp': str(installed), 'installedVersion': version,
          'installedMainPids': running, 'installedAsarStillMatches': digest(installed) == receipt['appAsarSha256'],
          'signingPinPreserved': (root / '.dravion/macos-signing-identity.json').exists()}
(evidence / 'cleanup.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps(record))
