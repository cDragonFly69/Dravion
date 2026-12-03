"""Stage the verified bundle; replace only after the installed app exits normally."""
from pathlib import Path
import hashlib
import json
import plistlib
import subprocess
import time

root = Path.cwd()
evidence = Path(__file__).resolve().parent
candidate = root / '.dravion/code-bridge-builtin/package/mac-arm64/Dravion.app'
installed = Path('/Applications/Dravion.app')
staging = Path('/Applications/.Dravion-code-bridge-20261129.app')
backup = root / '.dravion/code-bridge-builtin/previous-installed.app'
expected = json.loads((evidence / 'package-result.json').read_text())
record = {'installed': False, 'normalQuitRequested': False, 'forcedTermination': False,
          'userDataWrittenByInstaller': False, 'staging': str(staging), 'backup': str(backup)}


def run(args, timeout=60):
    return subprocess.run(args, check=True, capture_output=True, text=True, timeout=timeout).stdout


def digest(app):
    return hashlib.sha256((app / 'Contents/Resources/app.asar').read_bytes()).hexdigest()


def app_pids():
    processes = run(['ps', '-axo', 'pid=,comm='])
    return [int(line.split(None, 1)[0]) for line in processes.splitlines()
            if line.split(None, 1)[-1].strip() == str(installed / 'Contents/MacOS/Dravion')]


try:
    assert expected['passed'] and digest(candidate) == expected['appAsarSha256']
    run(['codesign', '--verify', '--deep', '--strict', str(candidate)])
    record['previousVersion'] = plistlib.loads((installed / 'Contents/Info.plist').read_bytes())['CFBundleShortVersionString']
    previous = digest(installed)
    record['previousAsarSha256'] = previous
    assert not backup.exists(), 'A previous installation backup already exists; inspect before proceeding.'
    if staging.exists():
        assert digest(staging) == expected['appAsarSha256'], 'Staging does not match the verified build.'
    else:
        run(['ditto', str(candidate), str(staging)])
    run(['codesign', '--verify', '--deep', '--strict', str(staging)])
    record['stagedVerified'] = True
    if app_pids():
        record['normalQuitRequested'] = True
        try:
            run(['osascript', '-e', 'tell application "/Applications/Dravion.app" to quit'], timeout=15)
        except subprocess.TimeoutExpired:
            record['normalQuitTimedOut'] = True
        deadline = time.monotonic() + 12
        while app_pids() and time.monotonic() < deadline:
            time.sleep(0.25)
    remaining = app_pids()
    if remaining:
        record['blockedRunningPids'] = remaining
        record['reason'] = 'The old app did not finish normal quit; preserve its window and all unsaved state.'
    else:
        assert digest(installed) == previous, 'Installed application changed during validation.'
        installed.rename(backup)
        try:
            staging.rename(installed)
        except OSError:
            backup.rename(installed)
            raise
        assert digest(installed) == expected['appAsarSha256']
        run(['codesign', '--verify', '--deep', '--strict', str(installed)])
        record.update(installed=True, installedVersion=expected['version'], installedAsarSha256=expected['appAsarSha256'])
finally:
    (evidence / 'installation.json').write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps(record, ensure_ascii=False))
