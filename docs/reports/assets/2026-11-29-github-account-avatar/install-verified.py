"""Replace only a normally closed Tavro with the accepted bundle and retain rollback."""
from pathlib import Path
import hashlib
import json
import subprocess

root = Path.cwd()
evidence = Path(__file__).resolve().parent
candidate = root / '.dravion/github-account-avatar/package/mac-arm64/Tavro.app'
installed = Path('/Applications/Tavro.app')
staging = Path('/Applications/.Tavro-account-avatar-20261129.app')
backup = root / '.dravion/github-account-avatar/previous-Tavro.app'
digest = lambda app: hashlib.sha256((app / 'Contents/Resources/app.asar').read_bytes()).hexdigest()
result = {'installed': False, 'userDataModifiedByInstaller': False, 'forcedTermination': False}

def run(args):
    return subprocess.run(args, capture_output=True, text=True, check=True, timeout=60).stdout

try:
    expected = json.loads((evidence / 'package-result.json').read_text())
    assert expected['passed'] and digest(candidate) == expected['appAsarSha256']
    assert json.loads((evidence / 'packaged/result.json').read_text())['passed']
    processes = run(['/bin/ps', '-axo', 'comm=']).splitlines()
    assert '/Applications/Tavro.app/Contents/MacOS/Tavro' not in [row.strip() for row in processes], 'Tavro must quit normally before installation'
    assert not staging.exists() and not backup.exists(), 'Refusing to overwrite a prior staging or backup'
    run(['/usr/bin/ditto', str(candidate), str(staging)])
    run(['/usr/bin/codesign', '--verify', '--deep', '--strict', str(staging)])
    assert digest(staging) == expected['appAsarSha256']
    if installed.exists():
        result['previousAsarSha256'] = digest(installed)
        installed.rename(backup)
    try:
        staging.rename(installed)
    except BaseException:
        if backup.exists() and not installed.exists():
            backup.rename(installed)
        raise
    assert digest(installed) == expected['appAsarSha256']
    run(['/usr/bin/codesign', '--verify', '--deep', '--strict', str(installed)])
    result.update(installed=True, app=str(installed), version=expected['version'], appAsarSha256=expected['appAsarSha256'], backup=str(backup))
finally:
    (evidence / 'installation.json').write_text(json.dumps(result, indent=2) + '\n')
    print(json.dumps(result))
