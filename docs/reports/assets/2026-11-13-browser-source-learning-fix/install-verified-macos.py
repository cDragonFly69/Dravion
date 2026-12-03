"""Install a verified Dravion build without writing business data."""
from datetime import datetime, timezone
from pathlib import Path
import argparse
import hashlib
import json
import os
import plistlib
import signal
import shutil
import sqlite3
import subprocess
import time

parser = argparse.ArgumentParser(description=__doc__)
for option in ['root', 'candidate', 'expected', 'sources', 'record', 'trash-directory']:
    parser.add_argument('--' + option, type=Path, required=True)
parser.add_argument('--accepted-post-build-changes', type=Path,
                    help='Exact source hashes changed by independent work after a stable, verified package build; never included in the installed package')
arguments = parser.parse_args()
ROOT = arguments.root.resolve()
CANDIDATE = arguments.candidate
INSTALLED = Path('/Applications/Dravion.app')
DATA = Path.home() / 'Library/Application Support/RelayNative'
EXPECTED = json.loads(arguments.expected.read_text())
SOURCES = json.loads(arguments.sources.read_text())
POST_BUILD = json.loads(arguments.accepted_post_build_changes.read_text()) if arguments.accepted_post_build_changes else None
if POST_BUILD is not None:
    if (not EXPECTED.get('sourceInputsStableDuringBuild')
            or POST_BUILD.get('builtInputSHA256') != EXPECTED['sourceInputSHA256']
            or SOURCES.get('combined') != EXPECTED['sourceInputSHA256']
            or not POST_BUILD.get('files')):
        raise RuntimeError('Post-build change record does not match the verified build')
    for name, change in POST_BUILD['files'].items():
        if SOURCES['files'].get(name) != change.get('builtSHA256') or not change.get('currentSHA256'):
            raise RuntimeError('Invalid post-build change record: ' + name)
BUILD = EXPECTED['build']
STAGING = INSTALLED.parent / f'.Dravion-install-{BUILD}.app'
RECORD = arguments.record
LSREGISTER = '/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister'
NATIVE = Path('Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost')
ASAR = Path('Contents/Resources/app.asar')


def run(*args, timeout=45):
    # macOS may truncate an unrelated process's argv inside a UTF-8 character.
    # Installed/candidate identities below are exact ASCII bundle-path matches.
    errors = 'replace' if args[0] == 'ps' else 'strict'
    return subprocess.run(args, check=True, capture_output=True, text=True, errors=errors, timeout=timeout).stdout


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':'), ensure_ascii=False).encode()).hexdigest()


def info(path):
    return plistlib.loads((path / 'Contents/Info.plist').read_bytes())


def canonical(value, field=''):
    if isinstance(value, dict):
        return {key: canonical(part, key) for key, part in value.items()}
    if isinstance(value, list):
        return sorted(value) if field == 'weekdays' else [canonical(part) for part in value]
    return value


def verify_sources():
    changed = {name: {'builtSHA256': expected, 'currentSHA256': sha(ROOT / name) if (ROOT / name).is_file() else None}
               for name, expected in SOURCES['files'].items()
               if not (ROOT / name).is_file() or sha(ROOT / name) != expected}
    accepted = POST_BUILD['files'] if POST_BUILD is not None else {}
    if changed != accepted:
        raise RuntimeError(f'Build inputs changed beyond the reviewed post-build record: {sorted(changed)}')


def verify_bundle(path):
    if info(path)['CFBundleVersion'] != BUILD:
        raise RuntimeError('Candidate build changed')
    if sha(path / ASAR) != EXPECTED['appArchiveSHA256'] or sha(path / NATIVE) != EXPECTED['nativeHostSHA256']:
        raise RuntimeError('Candidate executable hashes changed')
    run('codesign', '--verify', '--deep', '--strict', str(path))


def processes():
    result = []
    for row in run('ps', '-axo', 'pid=,ppid=,command=').splitlines():
        parts = row.strip().split(None, 2)
        if len(parts) == 3 and parts[2].startswith(str(INSTALLED) + '/'):
            result.append((int(parts[0]), int(parts[1]), parts[2]))
    return result


def snapshot():
    state = json.loads((DATA / 'state.json').read_text())
    with sqlite3.connect((DATA / 'workforce/workforce.sqlite').as_uri() + '?mode=ro', uri=True, timeout=2) as db:
        db.execute('BEGIN')
        assignments = [json.loads(row[0]) for row in db.execute('SELECT body FROM objects WHERE kind=?', ('assignment',))]
        calls = [json.loads(row[0]) for row in db.execute('SELECT body FROM objects WHERE kind=?', ('workforce-call',))]
        assistant_calls = [json.loads(row[0]) for row in db.execute('SELECT body FROM objects WHERE kind=?', ('assistant-call',))]
        messages = db.execute('SELECT channel_id,seq,id,body FROM messages ORDER BY channel_id,seq').fetchall()
        integrity = db.execute('PRAGMA quick_check').fetchone()[0]
    active = sum(row.get('state') not in {'completed', 'failed', 'cancelled', 'handed_off'} or row.get('callState') != 'idle' for row in assignments)
    active += sum(row.get('status') not in {'succeeded', 'failed', 'cancelled'} for row in state['runs'])
    active += sum(row.get('status') not in {'succeeded', 'failed', 'interrupted', 'cancelled'} for row in calls)
    active += sum(not row.get('endedAt') for row in assistant_calls)
    if integrity != 'ok' or active:
        raise RuntimeError(f'Installation preflight failed: integrity={integrity}, activeOrUnconfirmed={active}')
    return {
        'messageCount': len(messages), 'messagesSHA256': digest(messages),
        'configurationSHA256': digest(canonical({key: state[key] for key in ['roles', 'connections', 'routing', 'modelPolicies']})),
        'assignmentCount': len(assignments), 'activeOrUnconfirmed': active, 'databaseQuickCheck': integrity,
    }


verify_sources()
if CANDIDATE.is_symlink() or CANDIDATE.resolve() == INSTALLED.resolve() or INSTALLED.resolve() in CANDIDATE.resolve().parents:
    raise RuntimeError('Candidate must be a separate, non-symlink application bundle')
verify_bundle(CANDIDATE)
previous_build = info(INSTALLED)['CFBundleVersion']
if previous_build != EXPECTED['previousInstalledBuild']:
    raise RuntimeError(f'Installed build changed concurrently: {previous_build}')
trash = arguments.trash_directory
if trash.parent != Path.home() / '.Trash' or trash.is_symlink():
    raise RuntimeError('Invalid cleanup Trash directory')
trash.mkdir(exist_ok=True)
backup = trash / f'Dravion-replaced-{previous_build}-by-{BUILD}.app'
if STAGING.exists() or backup.exists() or RECORD.exists():
    raise RuntimeError('Inspect existing staging, backup, or installation record before retrying')
old_archive = sha(INSTALLED / ASAR)
old_native = sha(INSTALLED / NATIVE)
snapshot()
run('ditto', str(CANDIDATE), str(STAGING))
verify_bundle(STAGING)
verify_sources()
before = snapshot()
if info(INSTALLED)['CFBundleVersion'] != previous_build or sha(INSTALLED / ASAR) != old_archive or sha(INSTALLED / NATIVE) != old_native:
    raise RuntimeError('Installed application changed during staging')
old_processes = processes()
main = [pid for pid, _, command in old_processes if command == str(INSTALLED / 'Contents/MacOS/Dravion')]
if len(main) > 1:
    raise RuntimeError('More than one installed main process is running')
for pid in main:
    os.kill(pid, signal.SIGTERM)
deadline = time.monotonic() + 15
while processes() and time.monotonic() < deadline:
    time.sleep(0.2)
if processes():
    raise RuntimeError('Normal application quit did not finish; nothing was replaced')
if snapshot() != before:
    run('open', '-a', str(INSTALLED))
    raise RuntimeError('Business state changed before installation; original application reopened')
if info(INSTALLED)['CFBundleVersion'] != previous_build:
    run('open', '-a', str(INSTALLED))
    raise RuntimeError('Installed application changed before replacement')
INSTALLED.rename(backup)
try:
    STAGING.rename(INSTALLED)
except OSError:
    backup.rename(INSTALLED)
    run('open', '-a', str(INSTALLED))
    raise
verify_bundle(INSTALLED)
run(LSREGISTER, '-f', str(INSTALLED), timeout=10)
run('open', '-a', str(INSTALLED))
deadline = time.monotonic() + 15
while time.monotonic() < deadline:
    current = processes()
    if any(command == str(INSTALLED / 'Contents/MacOS/Dravion') for _, _, command in current) and any(command.startswith(str(INSTALLED / NATIVE)) for _, _, command in current):
        break
    time.sleep(0.2)
time.sleep(3)
current = processes()
after = snapshot()
record = {
    **EXPECTED,
    'installedPath': str(INSTALLED), 'candidatePath': str(CANDIDATE), 'backupPath': str(backup),
    'previousBuild': previous_build, 'previousAppArchiveSHA256': old_archive, 'previousNativeHostSHA256': old_native,
    'installedAtUTC': datetime.now(timezone.utc).isoformat(),
    'stagingSignatureVerified': True, 'strictSignatureVerified': True, 'installedMatchesTestedPackage': True,
    'oldApplicationWasRunning': bool(main), 'oldApplicationExitedNormally': True,
    'appDataWrittenByInstaller': False, 'before': before, 'after': after,
    'preserved': {key: before[key] == after[key] for key in before},
    'mainProcessRunning': any(command == str(INSTALLED / 'Contents/MacOS/Dravion') for _, _, command in current),
    'nativeHostRunning': any(command.startswith(str(INSTALLED / NATIVE)) for _, _, command in current),
    'debugArgumentsPresent': any('--remote-debugging' in command or '--inspect' in command or '--fixture' in command for _, _, command in current),
    'oldAppMovedToTrash': True, 'trashEmptied': False,
    'postBuildSourceChangesExcludedFromInstalledPackage': POST_BUILD,
    'command': ['python3', str(Path(__file__)), *os.sys.argv[1:]],
}
RECORD.write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n')
print(json.dumps(record, ensure_ascii=False, indent=2))
if not all(record['preserved'].values()) or not record['mainProcessRunning'] or not record['nativeHostRunning'] or record['debugArgumentsPresent']:
    raise RuntimeError('Post-install verification failed; inspect installation record')
verify_bundle(CANDIDATE)
if CANDIDATE.is_symlink() or any(str(CANDIDATE) + '/' in command for command in run('ps', '-axo', 'command=').splitlines()):
    raise RuntimeError('Cannot remove a replaced build copy while it is in use')
shutil.rmtree(CANDIDATE)
record['extraBuildCopyRemoved'] = not CANDIDATE.exists()
RECORD.write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'extraBuildCopyRemoved': record['extraBuildCopyRemoved']}))
