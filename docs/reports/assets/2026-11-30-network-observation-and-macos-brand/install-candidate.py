"""Install the verified Tavro candidate without Apple Events or forced quits."""
import ctypes
import hashlib
import json
import os
import plistlib
import shutil
import subprocess
import tempfile
from pathlib import Path


CANDIDATE = Path('/private/tmp/dravion-macos-candidate-8/output/mac-arm64/Tavro.app')
INSTALLED = Path('/Applications/Tavro.app')
BACKUP = Path('/private/tmp/dravion-macos-candidate-8/previous-Tavro.app')
EVIDENCE = Path(__file__).resolve().parent / 'install-result.json'
EXPECTED_ID = 'com.stablyai.tavro'
LEGACY_ID = 'com.stablyai.orca'
EXPECTED_VERSION = '1.4.214-local.1796018899309.c276d0b22a8a'
EXPECTED_ASAR = '05996165d6ef0ea717c81dc69afffbf9ab3f2f4521162cc6f21a60dede04abb5'


def run(args, timeout=60):
    return subprocess.run(args, check=True, capture_output=True, text=True, timeout=timeout)


def info(app):
    return plistlib.loads((app / 'Contents/Info.plist').read_bytes())


def asar_sha(app):
    return hashlib.sha256((app / 'Contents/Resources/app.asar').read_bytes()).hexdigest()


def main_pids():
    executable = str(INSTALLED / 'Contents/MacOS/Tavro')
    rows = (line.split(maxsplit=1) for line in run(['/bin/ps', '-axo', 'pid=,comm=']).stdout.splitlines())
    return [int(row[0]) for row in rows if len(row) == 2 and row[1] == executable]


def verify(app, expected_id, expected_asar):
    metadata = info(app)
    if metadata['CFBundleIdentifier'] != expected_id:
        raise RuntimeError(f"Unexpected app ID: {metadata['CFBundleIdentifier']}")
    if expected_id == EXPECTED_ID and metadata['CFBundleVersion'] != EXPECTED_VERSION:
        raise RuntimeError(f"Unexpected version: {metadata['CFBundleVersion']}")
    actual_asar = asar_sha(app)
    if expected_asar and actual_asar != expected_asar:
        raise RuntimeError('The app.asar hash does not match the verified candidate.')
    run(['/usr/bin/codesign', '--verify', '--deep', '--strict', str(app)], timeout=180)
    details = run(['/usr/bin/codesign', '-d', '--verbose=4', str(app)]).stderr
    team = next((line.split('=', 1)[1] for line in details.splitlines() if line.startswith('TeamIdentifier=')), None)
    if expected_id == EXPECTED_ID and team != 'GLW4LC32UW':
        raise RuntimeError(f'Unexpected signing team: {team}')
    return {'version': metadata['CFBundleVersion'], 'bundleId': metadata['CFBundleIdentifier'],
            'appAsarSha256': actual_asar, 'teamId': team}


def exchange(left, right):
    rename = ctypes.CDLL('/usr/lib/libSystem.B.dylib', use_errno=True).renamex_np
    rename.argtypes = [ctypes.c_char_p, ctypes.c_char_p, ctypes.c_uint]
    if rename(os.fsencode(left), os.fsencode(right), 0x00000002) != 0:
        error = ctypes.get_errno()
        raise OSError(error, os.strerror(error))


def main():
    record = {'installed': False, 'appleEventsUsed': False, 'forcedTermination': False}
    staging = None
    try:
        if not INSTALLED.is_dir() or not CANDIDATE.is_dir():
            raise RuntimeError('The installed app or verified candidate is missing.')
        if info(INSTALLED)['CFBundleIdentifier'] != LEGACY_ID:
            raise RuntimeError('The installed app identity changed; refusing to replace it.')
        if BACKUP.exists():
            raise RuntimeError(f'Rollback path already exists: {BACKUP}')
        if os.stat(INSTALLED.parent).st_dev != os.stat(BACKUP.parent).st_dev:
            raise RuntimeError('The install and rollback paths are not on the same volume.')
        if main_pids():
            raise RuntimeError('Tavro is running. Save work and quit it normally before installing.')

        record['candidate'] = verify(CANDIDATE, EXPECTED_ID, EXPECTED_ASAR)
        record['previous'] = {
            'version': info(INSTALLED)['CFBundleVersion'],
            'bundleId': info(INSTALLED)['CFBundleIdentifier'],
            'appAsarSha256': asar_sha(INSTALLED)
        }
        staging = Path(tempfile.mkdtemp(prefix='.Tavro-install-20261130-', dir=INSTALLED.parent))
        clone = staging / 'Tavro.app'
        run(['/usr/bin/ditto', str(CANDIDATE), str(clone)], timeout=600)
        verify(clone, EXPECTED_ID, EXPECTED_ASAR)

        if main_pids():
            raise RuntimeError('Tavro started during staging; no files were replaced.')
        exchange(clone, INSTALLED)
        try:
            record['installedBundle'] = verify(INSTALLED, EXPECTED_ID, EXPECTED_ASAR)
            os.rename(clone, BACKUP)
        except Exception:
            exchange(clone, INSTALLED)
            raise
        staging.rmdir()
        staging = None
        record.update(installed=True, app=str(INSTALLED), rollback=str(BACKUP))
    finally:
        if staging and staging.exists() and (staging / 'Tavro.app').exists():
            if info(INSTALLED)['CFBundleIdentifier'] == LEGACY_ID:
                shutil.rmtree(staging)
        EVIDENCE.write_text(json.dumps(record, indent=2) + '\n')
        print(json.dumps(record))


if __name__ == '__main__':
    main()
