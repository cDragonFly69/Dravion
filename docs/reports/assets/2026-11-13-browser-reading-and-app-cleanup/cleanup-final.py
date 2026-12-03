"""Remove verified duplicate Dravion bundles from their launch locations, preserving user data."""
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
import hashlib
import json
import plistlib
import shutil
import sqlite3
import subprocess

INSTALLED = Path('/Applications/Dravion.app')
DATA = Path.home() / 'Library/Application Support/RelayNative'
MANIFEST = Path('/tmp/dravion-browser-readfix-final-inventory.json')
RECORD = Path('/tmp/dravion-browser-readfix-final-cleanup.json')
LSREGISTER = '/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister'
IDS = {'ai.dravion.desktop.universal', 'local.relay.native'}


def info(path):
    return plistlib.loads((path / 'Contents/Info.plist').read_bytes())


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':'), ensure_ascii=False).encode()).hexdigest()


def canonical(value, field=''):
    if isinstance(value, dict):
        return {key: canonical(part, key) for key, part in value.items()}
    if isinstance(value, list):
        return sorted(value) if field == 'weekdays' else [canonical(part) for part in value]
    return value


def data_snapshot():
    state = json.loads((DATA / 'state.json').read_text())
    with sqlite3.connect((DATA / 'workforce/workforce.sqlite').as_uri() + '?mode=ro', uri=True, timeout=2) as db:
        messages = db.execute('SELECT channel_id,seq,id,body FROM messages ORDER BY channel_id,seq').fetchall()
        assignments = [json.loads(row[0]) for row in db.execute('SELECT body FROM objects WHERE kind=?', ('assignment',))]
        integrity = db.execute('PRAGMA quick_check').fetchone()[0]
    active = sum(row['state'] not in {'completed', 'failed', 'cancelled', 'handed_off'} or row['callState'] != 'idle' for row in assignments)
    active += sum(row['status'] not in {'succeeded', 'failed', 'cancelled'} for row in state['runs'])
    if active or integrity != 'ok':
        raise RuntimeError(f'Active calls or invalid database prevent cleanup: {active}, {integrity}')
    return {'messageCount': len(messages), 'messagesSHA256': digest(messages),
            'configurationSHA256': digest(canonical({key: state[key] for key in ['roles', 'connections', 'routing', 'modelPolicies']})),
            'databaseQuickCheck': integrity, 'activeOrUnconfirmed': active}


def running_commands():
    return subprocess.run(['ps', '-axo', 'command='], check=True, capture_output=True, text=True).stdout.splitlines()


manifest = json.loads(MANIFEST.read_text())
build = info(INSTALLED)['CFBundleVersion']
subprocess.run(['codesign', '--verify', '--deep', '--strict', str(INSTALLED)], check=True, capture_output=True, text=True, timeout=45)
candidates = [row for row in manifest['apps'] if Path(row['realPath']) != INSTALLED]
if any(str(row['build']) > build for row in candidates):
    raise RuntimeError('A newer bundle exists; select it before removing duplicates')
if RECORD.exists():
    record = json.loads(RECORD.read_text())
    if record['retainedApp'] != str(INSTALLED) or record['retainedBuild'] != build:
        raise RuntimeError('The app selected for this cleanup changed')
    before = record['before']
    trash = Path(record['trashDirectory'])
    if trash.parent != Path.home() / '.Trash' or not trash.is_dir():
        raise RuntimeError('Invalid recorded Trash directory')
    for previous in record['removed']:
        if Path(previous['originalPath']).exists() or info(Path(previous['trashPath']))['CFBundleVersion'] != previous['build']:
            raise RuntimeError('An earlier cleanup result changed')
    if data_snapshot() != before:
        raise RuntimeError('Business data changed since the earlier cleanup; inspect before continuing')
else:
    before = data_snapshot()
    trash = Path.home() / '.Trash' / ('Dravion-old-apps-' + datetime.now(ZoneInfo('Asia/Shanghai')).strftime('%Y%m%d-%H%M%S'))
    trash.mkdir(parents=True, exist_ok=False)
    record = {'retainedApp': str(INSTALLED), 'retainedBuild': build, 'trashDirectory': str(trash),
              'userAuthorization': 'Remove previous Dravion apps and open the latest app.',
              'deletionMode': 'moved-to-Trash; Trash was not emptied', 'before': before, 'removed': [],
              'scanExceptions': manifest['errors'], 'businessDataWrittenByCleanup': False}


def save():
    RECORD.write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n')


save()
for index, row in enumerate(candidates, start=1):
    path = Path(row['realPath'])
    if any(previous['originalPath'] == str(path) for previous in record['removed']):
        continue
    if path.is_symlink() or path.suffix != '.app' or path == INSTALLED or not path.is_dir():
        raise RuntimeError(f'Invalid cleanup target: {path}')
    actual = info(path)
    if actual.get('CFBundleIdentifier') not in IDS or actual.get('CFBundleVersion') != row['build']:
        raise RuntimeError(f'Bundle identity changed: {path}')
    if any(str(path) + '/' in command or str(Path(row['path'])) + '/' in command for command in running_commands()):
        raise RuntimeError(f'An application process is still using {path}')
    unregister = subprocess.run([LSREGISTER, '-u', str(path)], capture_output=True, text=True, timeout=10)
    if unregister.returncode == 1 and ': -10814' in unregister.stderr:
        record.setdefault('unregisteredBundles', []).append({'path': str(path), 'status': 'Launch Services has no application registration (-10814)'})
    elif unregister.returncode != 0:
        record['failedLaunchServicesUnregister'] = {'path': str(path), 'exitCode': unregister.returncode, 'error': unregister.stderr}
        save()
        raise RuntimeError(f'Launch Services could not unregister {path}')
    destination = trash / f'Dravion-{row["build"]}-{index:02d}.app'
    if destination.exists():
        raise RuntimeError('Trash destination already exists')
    shutil.move(str(path), str(destination))
    record['removed'].append({'originalPath': str(path), 'build': row['build'], 'bundleID': row['bundleID'], 'trashPath': str(destination)})
    save()
after = data_snapshot()
record['after'] = after
record['dataPreserved'] = before == after
record['removedCount'] = len(record['removed'])
record['allOriginalPathsRemoved'] = all(not Path(row['originalPath']).exists() for row in record['removed'])
subprocess.run([LSREGISTER, '-f', str(INSTALLED)], check=True, capture_output=True, text=True, timeout=10)
subprocess.run(['open', '-a', str(INSTALLED)], check=True, capture_output=True, text=True, timeout=10)
record['openedRetainedApp'] = True
save()
print(json.dumps({key: record[key] for key in ['retainedApp', 'retainedBuild', 'removedCount', 'dataPreserved', 'allOriginalPathsRemoved', 'openedRetainedApp', 'trashDirectory']}, ensure_ascii=False, indent=2))
if not record['dataPreserved']:
    raise RuntimeError('Business data changed during cleanup; inspect the preserved snapshots')
