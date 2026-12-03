"""Install the accepted Tavro bundle after a normal quit; preserve prior apps for rollback."""
from pathlib import Path
import hashlib
import json
import os
import plistlib
import subprocess
import time

root = Path.cwd()
evidence = Path(__file__).resolve().parent
candidate = root / '.dravion/tavro-brand/package/mac-arm64/Tavro.app'
installed = Path('/Applications/Tavro.app')
legacy = Path('/Applications/Dravion.app')
staging = Path('/Applications/.Tavro-brand-20261129.app')
work = root / '.dravion/tavro-brand'
expected = json.loads((evidence / 'package-result.json').read_text())
record = {'installed': False, 'opened': False, 'normalQuitRequested': [], 'forcedTermination': False,
          'userDataWrittenByInstaller': False, 'staging': str(staging), 'backups': []}


def run(args, timeout=60, env=None):
    return subprocess.run(args, check=True, capture_output=True, text=True, timeout=timeout, env=env).stdout


def digest(app):
    return hashlib.sha256((app / 'Contents/Resources/app.asar').read_bytes()).hexdigest()


def app_processes():
    matches = []
    for line in run(['ps', '-axo', 'pid=,comm=']).splitlines():
        parts = line.split(None, 1)
        if len(parts) != 2:
            continue
        executable = Path(parts[1].strip())
        if executable.name not in {'Dravion', 'Tavro'}:
            continue
        app = executable.parent.parent.parent
        if app.suffix != '.app' or (app.parent != Path('/Applications') and not app.is_relative_to(root / '.dravion')):
            continue
        matches.append({'pid': int(parts[0]), 'app': str(app)})
    return matches


try:
    assert expected['passed'] and digest(candidate) == expected['appAsarSha256']
    assert json.loads((evidence / 'packaged-finalized/result.json').read_text())['passed']
    run(['codesign', '--verify', '--deep', '--strict', str(candidate)])
    previous = {str(app): digest(app) for app in [legacy, installed] if app.exists()}
    if staging.exists():
        assert digest(staging) == expected['appAsarSha256'], 'Existing staging belongs to another build.'
    else:
        run(['ditto', str(candidate), str(staging)])
    run(['codesign', '--verify', '--deep', '--strict', str(staging)])
    record['stagedVerified'] = True
    for app in sorted({row['app'] for row in app_processes()}):
        record['normalQuitRequested'].append(app)
        try:
            run(['osascript', '-e', f'tell application {json.dumps(app)} to quit'], timeout=15)
        except (subprocess.TimeoutExpired, subprocess.CalledProcessError) as error:
            record.setdefault('quitErrors', []).append(str(error))
    deadline = time.monotonic() + 12
    while app_processes() and time.monotonic() < deadline:
        time.sleep(0.25)
    remaining = app_processes()
    if remaining:
        record['blockedProcesses'] = remaining
        raise RuntimeError('The old app did not finish normal quit; all windows and unsaved state were preserved.')
    moved = []
    try:
        for app in [legacy, installed]:
            if not app.exists():
                continue
            assert digest(app) == previous[str(app)], 'Installed app changed during verification.'
            backup = work / f'previous-{app.name}'
            assert not backup.exists(), 'Prior installation backup already exists.'
            app.rename(backup)
            moved.append((app, backup))
            record['backups'].append({'from': str(app), 'to': str(backup), 'asarSha256': previous[str(app)]})
        staging.rename(installed)
    except BaseException:
        for app, backup in reversed(moved):
            if not app.exists():
                backup.rename(app)
        raise
    assert digest(installed) == expected['appAsarSha256']
    run(['codesign', '--verify', '--deep', '--strict', str(installed)])
    info = plistlib.loads((installed / 'Contents/Info.plist').read_bytes())
    record.update(installed=True, path=str(installed), version=info['CFBundleShortVersionString'], asarSha256=expected['appAsarSha256'])
    launch_env = {key: value for key, value in os.environ.items() if not key.startswith('ORCA_E2E_') and key != 'ORCA_BACKGROUND_LAUNCH'}
    run(['open', '-a', str(installed)], env=launch_env)
    deadline = time.monotonic() + 20
    while time.monotonic() < deadline:
        launched = [row for row in app_processes() if row['app'] == str(installed)]
        if launched:
            record.update(opened=True, processes=launched)
            break
        time.sleep(0.25)
    assert record['opened'], 'Launch did not produce the installed Tavro process.'
except BaseException as error:
    record['error'] = str(error)
    raise
finally:
    (evidence / 'installation.json').write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps(record, ensure_ascii=False))
