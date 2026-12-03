"""Install the verified bundle, retaining the previous installation for rollback."""
import datetime
import hashlib
import json
from pathlib import Path
import plistlib
import subprocess

root = Path.cwd()
evidence = Path(__file__).resolve().parent
source = root / '.dravion/first-message-latency/package/mac-arm64/Dravion.app'
target = Path('/Applications/Dravion.app')
staged = Path('/Applications/.Dravion-first-message.incoming.app')
backup = root / '.dravion/first-message-latency/previous-installed/Dravion.app'
package = json.loads((evidence / 'package-result.json').read_text())
previous = next(p for p in json.loads((evidence / 'running-builds.json').read_text())['packages'] if p['path'] == str(target))
record = {'installed': False, 'startedUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'target': str(target), 'backup': str(backup)}


def digest(app):
    return hashlib.sha256((app / 'Contents/Resources/app.asar').read_bytes()).hexdigest()


def run(args):
    return subprocess.run(args, check=True, capture_output=True, text=True, errors='replace', timeout=60).stdout


def ensure_inactive_target():
    commands = run(['ps', '-axo', 'comm=']).splitlines()
    assert not any(str(target) + '/' in command.strip() for command in commands), 'Installed target is running; installation left unchanged.'


try:
    assert package['passed'] and digest(source) == package['appAsarSha256']
    assert digest(target) == previous['asarSha256'], 'Installed version changed concurrently.'
    assert not staged.exists() and not backup.exists(), 'Do not overwrite an existing staging or rollback bundle.'
    ensure_inactive_target()
    run(['codesign', '--verify', '--deep', '--strict', str(source)])
    run(['ditto', str(source), str(staged)])
    run(['codesign', '--verify', '--deep', '--strict', str(staged)])
    assert digest(staged) == package['appAsarSha256']
    ensure_inactive_target()
    backup.parent.mkdir(parents=True, exist_ok=True)
    target.rename(backup)
    try:
        staged.rename(target)
    except BaseException:
        backup.rename(target)
        raise
    run(['codesign', '--verify', '--deep', '--strict', str(target)])
    assert digest(target) == package['appAsarSha256']
    record.update({
        'installed': True,
        'version': plistlib.loads((target / 'Contents/Info.plist').read_bytes())['CFBundleShortVersionString'],
        'asarSha256': digest(target),
        'previousVersion': previous['version'],
        'previousBundleRetained': backup.exists(),
        'runningOldAppTerminated': False,
        'userDataModified': False,
        'signatureVerified': True,
    })
except BaseException as error:
    record['error'] = str(error)
    raise
finally:
    (evidence / 'installation.json').write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps(record, ensure_ascii=False))
