"""Install the verified continuation build after a normal UI quit; never edit user data."""
import collections
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import plistlib
import sqlite3
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[4]
ASSETS = Path(__file__).resolve().parent
WORK = Path('/tmp/dravion-two-task-final-20261109')
INSTALLED = Path('/Applications/Dravion.app')
CANDIDATE = ROOT / 'platforms/desktop/release/Dravion.app'
DATA = Path.home() / 'Library/Application Support/RelayNative'
STAGING = INSTALLED.parent / '.Dravion-continuation-20261109.app'
BACKUP = WORK / 'previous-installed-20261109212752.app'
EXPECTED_BUILD = '20261109231233'
EXPECTED_HASH = 'bff6a45fe73f5135a38e42277d2c03b96e7ce8e7950cd25d2fa946bdc9d25eec'
PREVIOUS_BUILD = '20261109212752'
ROLE_FIELDS = ['id', 'model', 'effort', 'enabled', 'fileAccess', 'workHours', 'standIns', 'prompt']
CONNECTION_FIELDS = ['id', 'kind', 'transport', 'binaryPath', 'model', 'allowedModels', 'maxConcurrentSessions']


def run(*command):
    return subprocess.run(command, check=True, text=True, capture_output=True, timeout=45).stdout


def digest(value):
    return hashlib.sha256(value).hexdigest()


def normalized(value, key=''):
    if isinstance(value, dict):
        return {name: normalized(part, name) for name, part in value.items()}
    if isinstance(value, list):
        return sorted(value) if key == 'weekdays' else [normalized(part) for part in value]
    return value


def content_hash(value):
    return digest(json.dumps(normalized(value), sort_keys=True).encode())


def snapshot():
    state = json.loads((DATA / 'state.json').read_text())
    with sqlite3.connect(f'file:{DATA / "workforce/workforce.sqlite"}?mode=ro', uri=True) as database:
        assignments = database.execute("SELECT json_extract(body, '$.state'), json_extract(body, '$.callState'), count(*) FROM objects WHERE kind='assignment' GROUP BY 1,2").fetchall()
        messages = database.execute('SELECT * FROM messages ORDER BY rowid').fetchall()
        assistant = database.execute("SELECT id, body FROM objects WHERE kind='assistant-settings' ORDER BY id").fetchall()
    settings = dict(roles=[{key: role.get(key) for key in ROLE_FIELDS} for role in state['roles']],
                    connections=[{key: connection.get(key) for key in CONNECTION_FIELDS} for connection in state['connections']],
                    routing=state['routing'])
    return dict(runCount=len(state['runs']), runStates=dict(collections.Counter(row['status'] for row in state['runs'])),
                assignmentCount=sum(row[2] for row in assignments), assignmentStates=assignments,
                messageCount=len(messages), roleCount=len(state['roles']), connectionCount=len(state['connections']),
                unconfirmedRuns=sum(row.get('externalTurnUnconfirmed') is True for row in state['runs']),
                criticalSettingsSHA256=content_hash(settings), assistantSettingsSHA256=content_hash(assistant),
                messagesSHA256=content_hash(messages), runsSHA256=content_hash(state['runs']),
                stateGroupsSHA256={key: content_hash(state[key]) for key in state if key != 'runs'})


def require_idle(value):
    if any(status not in {'succeeded', 'failed', 'cancelled'} for status in value['runStates']):
        raise RuntimeError('An open task prevents installation.')
    if value['unconfirmedRuns'] or any(state not in {'completed', 'failed', 'cancelled', 'handed_off'} or call != 'idle'
                                       for state, call, count in value['assignmentStates']):
        raise RuntimeError('A queued, running or unconfirmed chat prevents installation.')


def pids():
    prefix = str(INSTALLED / 'Contents/MacOS/Relay')
    return [int(parts[0]) for line in run('/bin/ps', '-axo', 'pid=,command=').splitlines()
            if len(parts := line.strip().split(None, 1)) == 2
            and (parts[1] == prefix or parts[1].startswith(prefix + ' '))]


def validate_candidate():
    info = plistlib.loads((CANDIDATE / 'Contents/Info.plist').read_bytes())
    assert info['CFBundleVersion'] == EXPECTED_BUILD, 'Candidate changed'
    assert digest((CANDIDATE / 'Contents/MacOS/Relay').read_bytes()) == EXPECTED_HASH, 'Binary changed'
    for path, expected in json.loads((ASSETS / 'source-sha256.json').read_text()).items():
        if path.startswith('platforms/'):
            assert digest((ROOT / path).read_bytes()) == expected, f'Source changed: {path}'
    run('/usr/bin/codesign', '--verify', '--deep', '--strict', str(CANDIDATE))
    licenses = CANDIDATE / 'Contents/Resources/Licenses'
    for source, target in [('LICENSE', 'JolyUI-LICENSE'), ('NOTICE.md', 'JolyUI-NOTICE.md')]:
        assert (licenses / target).read_bytes() == (ROOT / 'third_party/21st-interactions/liquid-metal-button' / source).read_bytes()
    return info


def prepare():
    validate_candidate()
    info = plistlib.loads((INSTALLED / 'Contents/Info.plist').read_bytes())
    assert info['CFBundleVersion'] == PREVIOUS_BUILD, 'Installed app changed elsewhere'
    assert not STAGING.exists() and not BACKUP.exists(), 'Inspect previous staging/backup first'
    before = snapshot()
    require_idle(before)
    record = dict(before=before, previousHash=digest((INSTALLED / 'Contents/MacOS/Relay').read_bytes()))
    (WORK / 'installation-prepared.json').write_text(json.dumps(record, indent=2) + '\n')
    run('/usr/bin/ditto', str(CANDIDATE), str(STAGING))
    run('/usr/bin/codesign', '--verify', '--deep', '--strict', str(STAGING))
    print(json.dumps({'prepared': True, 'runningPIDs': pids(), 'build': EXPECTED_BUILD}))


def install():
    info = validate_candidate()
    prepared = json.loads((WORK / 'installation-prepared.json').read_text())
    require_idle(snapshot())
    assert not pids(), 'Quit the installed app normally through its UI before installation'
    assert digest((INSTALLED / 'Contents/MacOS/Relay').read_bytes()) == prepared['previousHash'], 'Installed app changed'
    assert digest((STAGING / 'Contents/MacOS/Relay').read_bytes()) == EXPECTED_HASH, 'Staging changed'
    INSTALLED.rename(BACKUP)
    try:
        STAGING.rename(INSTALLED)
    except OSError:
        BACKUP.rename(INSTALLED)
        raise
    run('/usr/bin/codesign', '--verify', '--deep', '--strict', str(INSTALLED))
    assert digest((INSTALLED / 'Contents/MacOS/Relay').read_bytes()) == EXPECTED_HASH
    run('/usr/bin/open', str(INSTALLED))
    deadline = time.monotonic() + 15
    while not pids() and time.monotonic() < deadline:
        time.sleep(0.2)
    assert pids(), 'Installed app did not start'
    time.sleep(2)
    after = snapshot()
    before = prepared['before']
    unchanged = {key: json.dumps(before[key], sort_keys=True) == json.dumps(after[key], sort_keys=True) for key in before}
    record = dict(installedPath=str(INSTALLED), previousBuild=PREVIOUS_BUILD,
                  version=info['CFBundleShortVersionString'], build=EXPECTED_BUILD, sha256=EXPECTED_HASH,
                  backup=str(BACKUP), strictSignatureVerified=True, installedPIDs=pids(),
                  dataDirectoriesWrittenByInstaller=False, before=before, after=after, unchanged=unchanged,
                  normalization='Only weekdays sets are sorted; other array order is preserved.',
                  verifiedAtUTC=datetime.now(timezone.utc).isoformat())
    (ASSETS / 'installation.json').write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({'build':EXPECTED_BUILD, 'unchanged':unchanged, 'pids':pids()}, indent=2))
    assert all(unchanged.values()), 'Inspect data comparison; no data was rewritten by the installer'


if __name__ == '__main__':
    {'prepare': prepare, 'install': install}[sys.argv[1]]()
