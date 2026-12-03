"""Install this verified build after a normal UI quit. Never write application data."""
from datetime import datetime, timezone
import hashlib
import importlib.util
import json
from pathlib import Path
import plistlib
import sqlite3
import subprocess
import sys
import time

ASSETS = Path(__file__).resolve().parent
ROOT = ASSETS.parents[3]
WORK = Path('/tmp/dravion-workspace-navigation-20261110')
INSTALLED = Path('/Applications/Dravion.app')
CANDIDATE = ROOT/'platforms/desktop/release/Dravion.app'
STAGING = INSTALLED.parent/'.Dravion-workspace-navigation-20261110.app'
BACKUP = WORK/'previous-installed.app'
PREPARED = WORK/'installation-prepared.json'
spec = importlib.util.spec_from_file_location('previous_installer', ASSETS.parent/'2026-11-09-employee-working-glow/install.py')
previous = importlib.util.module_from_spec(spec)
spec.loader.exec_module(previous)


def run(*command):
    return subprocess.run(command, check=True, capture_output=True, text=True, timeout=45).stdout


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def snapshot():
    value = previous.snapshot()
    with sqlite3.connect(f'file:{previous.DATA / "workforce/workforce.sqlite"}?mode=ro', uri=True) as database:
        assignments = database.execute("SELECT id, body FROM objects WHERE kind='assignment' ORDER BY id").fetchall()
    value['assignmentsSHA256'] = previous.content_hash([(key, json.loads(body)) for key, body in assignments])
    state = json.loads((previous.DATA/'state.json').read_text())
    value['connectionFieldSHA256'] = {
        previous.content_hash(connection['id']): {key: previous.content_hash(part) for key, part in connection.items()}
        for connection in state['connections']}
    return value


def require_inactive(value):
    if value['unconfirmedRuns'] or any(status not in {'succeeded', 'failed', 'cancelled'} for status in value['runStates']):
        raise RuntimeError('An active or unconfirmed task prevents installation')
    # Persisted, unstarted queued messages survive a normal shutdown; compare their complete bodies after restart.
    if any(state not in {'completed', 'failed', 'cancelled', 'handed_off', 'queued'} or call != 'idle'
           for state, call, count in value['assignmentStates']):
        raise RuntimeError('An active or unconfirmed chat prevents installation')


def candidate():
    expected = json.loads((ASSETS/'candidate.json').read_text())
    assert sha(CANDIDATE/'Contents/MacOS/Relay') == expected['sha256'], 'Candidate changed'
    for name, digest in json.loads((ASSETS/'source-sha256.json').read_text()).items():
        assert sha(ROOT/name) == digest, f'Build input changed: {name}'
    run('codesign', '--verify', '--deep', '--strict', str(CANDIDATE))
    return expected


def prepare():
    expected = candidate()
    assert not STAGING.exists() and not BACKUP.exists() and not PREPARED.exists(), 'Inspect earlier installation files'
    before = snapshot()
    require_inactive(before)
    info = plistlib.loads((INSTALLED/'Contents/Info.plist').read_bytes())
    record = dict(before=before, previousBuild=info['CFBundleVersion'], previousSHA256=sha(INSTALLED/'Contents/MacOS/Relay'))
    PREPARED.write_text(json.dumps(record, indent=2)+'\n')
    run('ditto', str(CANDIDATE), str(STAGING))
    run('codesign', '--verify', '--deep', '--strict', str(STAGING))
    print(json.dumps(dict(prepared=True, runningPIDs=previous.pids(), candidate=expected,
                          counts={key: before[key] for key in ['runCount','messageCount','assignmentCount','roleCount','connectionCount']},
                          previousBuild=record['previousBuild']), indent=2))


def install():
    expected = candidate()
    prepared = json.loads(PREPARED.read_text())
    require_inactive(snapshot())
    assert not previous.pids(), 'Quit the installed app normally through its UI first'
    assert sha(INSTALLED/'Contents/MacOS/Relay') == prepared['previousSHA256'], 'Installed app changed'
    assert sha(STAGING/'Contents/MacOS/Relay') == expected['sha256'], 'Staging changed'
    INSTALLED.rename(BACKUP)
    try:
        STAGING.rename(INSTALLED)
    except OSError:
        BACKUP.rename(INSTALLED)
        raise
    run('codesign', '--verify', '--deep', '--strict', str(INSTALLED))
    run('open', str(INSTALLED))
    deadline = time.monotonic()+15
    while not previous.pids() and time.monotonic() < deadline:
        time.sleep(0.2)
    assert previous.pids(), 'Installed app did not start'
    time.sleep(2)
    after = snapshot()
    before = prepared['before']
    unchanged = {key: previous.content_hash(before[key]) == previous.content_hash(after[key]) for key in before}
    field_changes = {connection: [field for field in set(before['connectionFieldSHA256'].get(connection, {})) | set(fields)
                                  if before['connectionFieldSHA256'].get(connection, {}).get(field) != fields.get(field)]
                     for connection, fields in after['connectionFieldSHA256'].items()}
    field_changes = {key: fields for key, fields in field_changes.items() if fields}
    record = dict(**expected, previousBuild=prepared['previousBuild'], installedPath=str(INSTALLED),
                  backup=str(BACKUP), strictSignatureVerified=True, installedPIDs=previous.pids(),
                  dataDirectoriesWrittenByInstaller=False, before=before, after=after, unchanged=unchanged,
                  changedConnectionFields=field_changes, verifiedAtUTC=datetime.now(timezone.utc).isoformat())
    (ASSETS/'installation.json').write_text(json.dumps(record, ensure_ascii=False, indent=2)+'\n')
    print(json.dumps(dict(build=expected['build'], unchanged=unchanged, changedConnectionFields=field_changes), indent=2))
    assert all(unchanged.values()), 'Inspect data comparison; installer did not rewrite data'


if __name__ == '__main__':
    {'prepare': prepare, 'install': install}[sys.argv[1]]()
