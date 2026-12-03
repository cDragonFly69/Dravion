"""Install the verified build, open it, then delete only the replaced application."""
import hashlib
import json
import os
import plistlib
import shutil
import subprocess
import sys
from pathlib import Path

evidence = Path(__file__).resolve().parent
root = evidence.parents[3]
candidate = root / '.dravion/question-card-app-install/package/mac-arm64/Tavro.app'
backup = root / '.dravion/question-card-app-install/previous-Tavro.app'
installed = Path('/Applications/Tavro.app')
before = json.loads((evidence / 'installed-before.json').read_text())
environment = {**os.environ, 'DEVELOPER_DIR': '/Applications/Xcode.app/Contents/Developer'}
environment.pop('TAVRO_BACKGROUND_LAUNCH', None)
subprocess.run([
    sys.executable,
    str(evidence.parent / '2026-12-01-model-picker-fidelity/install-built-app.py'),
    str(candidate), '--evidence', str(evidence), '--backup', str(backup),
    '--expected-version', before['version'],
], cwd=root, env=environment, check=True)
receipt = json.loads((evidence / 'installation.json').read_text())
assert receipt['replaced'] and receipt['opened']
assert Path(receipt['previousBundleRetainedAt']) == backup
assert backup.is_dir() and not backup.is_symlink() and backup.resolve() == backup
info = plistlib.loads((backup / 'Contents/Info.plist').read_bytes())
assert info['CFBundleIdentifier'] == 'com.stablyai.tavro'
assert info['CFBundleShortVersionString'] == before['version']
digest = lambda file: hashlib.sha256(file.read_bytes()).hexdigest()
assert digest(backup / 'Contents/Resources/app.asar') == receipt['oldAppAsarSha256']
assert digest(installed / 'Contents/Resources/app.asar') == receipt['appAsarSha256']
shutil.rmtree(backup)
receipt['oldApplicationDeleted'] = not backup.exists()
receipt['deletedOldApplicationPath'] = str(backup)
(evidence / 'installation.json').write_text(json.dumps(receipt, ensure_ascii=False, indent=2) + '\n')
print(json.dumps(receipt, ensure_ascii=False))
