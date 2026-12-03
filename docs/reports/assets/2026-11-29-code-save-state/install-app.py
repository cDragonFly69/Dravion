import hashlib
import json
from pathlib import Path
import plistlib
import subprocess

root = Path(__file__).resolve().parents[4]
source = root / '.dravion/code-save-state/package/mac-arm64/Tavro.app'
target = Path('/Applications/Tavro.app')
staging = Path('/Applications/.Tavro-code-save-state-20261129.app')
backup = root / '.dravion/code-save-state/previous-Tavro.app'
expected = '1ef16a210f378c39dc2618a8defd46bdd9d58879a4225406280319f994d547fe'

def digest(app):
    return hashlib.sha256((app / 'Contents/Resources/app.asar').read_bytes()).hexdigest()

def assert_stopped():
    lines = subprocess.check_output(['ps', '-axo', 'comm='], text=True).splitlines()
    assert str(target / 'Contents/MacOS/Tavro') not in [line.strip() for line in lines], 'Tavro must exit normally before replacement'

assert_stopped()
assert not staging.exists() and not backup.exists()
assert digest(source) == expected
subprocess.run(['/usr/bin/ditto', str(source), str(staging)], check=True)
subprocess.run(['/usr/bin/codesign', '--verify', '--deep', '--strict', str(staging)], check=True)
assert digest(staging) == expected
assert_stopped()
previous = digest(target)
target.rename(backup)
staging.rename(target)
subprocess.run(['/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister', '-f', str(target)], check=True)
with (target / 'Contents/Info.plist').open('rb') as file:
    info = plistlib.load(file)
record = {'installed': str(target), 'version': info['CFBundleShortVersionString'],
          'sha256': digest(target), 'previousSha256': previous, 'backup': str(backup),
          'userDataModified': False, 'oldDravionTerminated': False}
Path(__file__).with_name('installation.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps(record, indent=2))
