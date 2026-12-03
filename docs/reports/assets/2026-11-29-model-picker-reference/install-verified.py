"""Replace only a normally closed Tavro with the verified certificate-signed bundle."""
from pathlib import Path
import hashlib
import json
import subprocess
import time

root = Path.cwd()
evidence = Path(__file__).resolve().parent
candidate = root / '.dravion/model-picker-reference/package/mac-arm64/Tavro.app'
installed = Path('/Applications/Tavro.app')
staging = Path('/Applications/.Tavro-model-picker-reference-20261129.app')
backup = root / '.dravion/model-picker-reference/previous-Tavro.app'
result = {'installed': False, 'userDataModifiedByInstaller': False, 'forcedTermination': False}


def digest(app):
    return hashlib.sha256((app / 'Contents/Resources/app.asar').read_bytes()).hexdigest()


def run(args, timeout=60):
    return subprocess.run(args, capture_output=True, text=True, check=True, timeout=timeout).stdout


def live_pids():
    rows = run(['/bin/ps', '-axo', 'pid=,comm=']).splitlines()
    executable = str(installed / 'Contents/MacOS/Tavro')
    return [int(row.strip().split(None, 1)[0]) for row in rows
            if row.strip().split(None, 1)[-1] == executable]


try:
    expected = json.loads((evidence / 'package-result.json').read_text())
    assert expected['passed'] and digest(candidate) == expected['appAsarSha256']
    assert json.loads((evidence / 'packaged/result.json').read_text())['passed']
    assert not staging.exists() and not backup.exists(), 'Do not overwrite earlier staging or backup'
    if live_pids():
        result['normalQuitRequested'] = True
        try:
            run(['osascript', '-e', 'tell application "/Applications/Tavro.app" to quit'], timeout=15)
        except (subprocess.TimeoutExpired, subprocess.CalledProcessError) as error:
            result['normalQuitError'] = str(error)
        deadline = time.monotonic() + 10
        while live_pids() and time.monotonic() < deadline:
            time.sleep(0.25)
    remaining = live_pids()
    if remaining:
        result['blockedRunningPids'] = remaining
        result['reason'] = 'The app did not finish normal quit; preserve its unsaved state.'
    else:
        run(['/usr/bin/ditto', str(candidate), str(staging)])
        run(['/usr/bin/codesign', '--verify', '--deep', '--strict', str(staging)])
        assert digest(staging) == expected['appAsarSha256']
        if installed.exists():
            result['previousAsarSha256'] = digest(installed)
            installed.rename(backup)
        try:
            staging.rename(installed)
        except OSError:
            if backup.exists() and not installed.exists():
                backup.rename(installed)
            raise
        assert digest(installed) == expected['appAsarSha256']
        run(['/usr/bin/codesign', '--verify', '--deep', '--strict', str(installed)])
        result.update(installed=True, app=str(installed), version=expected['version'],
                      appAsarSha256=expected['appAsarSha256'], backup=str(backup))
finally:
    (evidence / 'installation.json').write_text(json.dumps(result, indent=2) + '\n')
    print(json.dumps(result))
