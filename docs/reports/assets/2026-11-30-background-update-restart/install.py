"""Verify and atomically install the signed Tavro build without forcing app termination."""
import ctypes
import hashlib
import json
import os
import plistlib
import shutil
import subprocess
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
CANDIDATE = ROOT / 'dist/mac-arm64/Tavro.app'
INSTALLED = Path('/Applications/Tavro.app')
BACKUP_ROOT = ROOT / '.dravion/background-update-restart'
BACKUP = BACKUP_ROOT / 'previous-Tavro.app'
EVIDENCE = Path(__file__).resolve().parent
APP_ID = 'com.stablyai.tavro'


def run(args, timeout=60, env=None):
    return subprocess.run(args, check=True, capture_output=True, text=True, timeout=timeout, env=env).stdout


def sha256(path):
    digest = hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(block)
    return digest.hexdigest()


def bundle_info(app):
    info = plistlib.loads((app / 'Contents/Info.plist').read_bytes())
    assert info['CFBundleIdentifier'] == APP_ID, f'Unexpected bundle id in {app}'
    return info


def signing_details(app):
    run(['/usr/bin/codesign', '--verify', '--deep', '--strict', str(app)], timeout=120)
    details = subprocess.run(['/usr/bin/codesign', '-dv', '--verbose=4', str(app)],
                             check=True, capture_output=True, text=True).stderr
    requirement_result = subprocess.run(['/usr/bin/codesign', '-d', '-r-', str(app)],
                                        check=True, capture_output=True, text=True)
    requirement = requirement_result.stdout + requirement_result.stderr
    cdhash = next(line.split('=', 1)[1] for line in details.splitlines() if line.startswith('CDHash='))
    team_id = next(line.split('=', 1)[1] for line in details.splitlines() if line.startswith('TeamIdentifier='))
    authorities = [line.split('=', 1)[1] for line in details.splitlines() if line.startswith('Authority=')]
    designated = next(line.split('=>', 1)[1].strip() for line in requirement.splitlines()
                      if line.startswith('designated =>'))
    assert team_id == 'GLW4LC32UW' and authorities, 'Stable Apple Development identity missing'
    return {'cdhash': cdhash, 'teamId': team_id, 'authorities': authorities,
            'designatedRequirement': designated}


def verify_bundle(app, expected_version=None, expected_asar=None):
    info = bundle_info(app)
    version = info['CFBundleShortVersionString']
    asar_hash = sha256(app / 'Contents/Resources/app.asar')
    if expected_version is not None:
        assert version == expected_version, f'Expected {expected_version}, found {version}'
    if expected_asar is not None:
        assert asar_hash == expected_asar, f'ASAR hash mismatch in {app}'
    signing = signing_details(app)
    return {'app': str(app), 'bundleId': info['CFBundleIdentifier'], 'version': version,
            'appAsarSha256': asar_hash, 'signing': signing}


def inspect_existing_bundle(app):
    info = bundle_info(app)
    result = {'version': info['CFBundleShortVersionString'],
              'appAsarSha256': sha256(app / 'Contents/Resources/app.asar')}
    try:
        result['signing'] = signing_details(app)
        result['signatureVerification'] = 'passed'
    except subprocess.CalledProcessError as error:
        result['signatureVerification'] = 'failed'
        result['signatureError'] = error.stderr.strip() or str(error)
    return result


def select_previous_copy_path(primary_backup, version):
    if not primary_backup.exists():
        return primary_backup
    version_tag = ''.join(char if char.isalnum() or char in '.-' else '-'
                          for char in version).strip('-.') or 'unknown'
    previous_copy = primary_backup.parent / f'previous-Tavro-{version_tag}-{time.time_ns()}.app'
    if previous_copy.exists():
        raise FileExistsError(f'Refusing to overwrite the previous app copy at {previous_copy}')
    return previous_copy


def compile_state_helper(directory):
    helper = directory / 'application-state'
    source = EVIDENCE / 'application-state.swift'
    run(['/usr/bin/swiftc', '-module-cache-path', str(directory / 'swift-cache'),
         str(source), '-o', str(helper)], timeout=120)
    return helper


def app_state(helper, action='state'):
    return json.loads(run([str(helper), action]))


def exchange(left, right):
    renamex = ctypes.CDLL('/usr/lib/libSystem.B.dylib', use_errno=True).renamex_np
    renamex.argtypes = [ctypes.c_char_p, ctypes.c_char_p, ctypes.c_uint]
    if renamex(os.fsencode(left), os.fsencode(right), 0x00000002) != 0:
        error = ctypes.get_errno()
        raise OSError(error, os.strerror(error))


def main():
    candidate = verify_bundle(CANDIDATE)
    assert candidate['version'].startswith('1.4.214-local.'), 'Candidate is not a local desktop build'
    pin = json.loads((ROOT / '.dravion/macos-signing-identity.json').read_text())
    assert pin['sha1'] == 'A77F94A409470DB39D17639678DDAC3DB1BE6FDE'
    assert pin['teamId'] == candidate['signing']['teamId']
    assert pin['requirement'] == candidate['signing']['designatedRequirement']
    (EVIDENCE / 'candidate-verification.json').write_text(
        json.dumps({'result': 'passed', **candidate}, indent=2) + '\n')

    BACKUP_ROOT.mkdir(parents=True, exist_ok=True)
    assert os.stat(INSTALLED.parent).st_dev == os.stat(BACKUP_ROOT).st_dev, 'Rollback must stay on the same volume'
    before = inspect_existing_bundle(INSTALLED)
    previous_copy = select_previous_copy_path(BACKUP, before['version'])
    stage_root = Path(tempfile.mkdtemp(prefix='.Tavro-install-', dir=INSTALLED.parent))
    staged = stage_root / 'Tavro.app'
    exchanged = False
    try:
        run(['/usr/bin/ditto', str(CANDIDATE), str(staged)], timeout=300)
        verify_bundle(staged, candidate['version'], candidate['appAsarSha256'])
        with tempfile.TemporaryDirectory(prefix='tavro-state-', dir='/private/tmp') as temp:
            helper = compile_state_helper(Path(temp))
            before_quit = app_state(helper)
            if before_quit:
                run([str(helper), 'quit'])
                deadline = time.monotonic() + 30
                while app_state(helper) and time.monotonic() < deadline:
                    time.sleep(0.25)
                if app_state(helper):
                    raise RuntimeError('Tavro did not complete a normal quit; no process was forced to stop.')
            exchange(staged, INSTALLED)
            exchanged = True
            try:
                installed = verify_bundle(INSTALLED, candidate['version'], candidate['appAsarSha256'])
            except Exception:
                exchange(staged, INSTALLED)
                exchanged = False
                raise
            try:
                os.rename(staged, previous_copy)
            except Exception:
                exchange(staged, INSTALLED)
                exchanged = False
                raise
            exchanged = False
            record = {'result': 'installed', 'app': str(INSTALLED), 'version': installed['version'],
                      'appAsarSha256': installed['appAsarSha256'], 'signing': installed['signing'],
                      'previousVersion': before['version'], 'previousAsarSha256': before['appAsarSha256'],
                      'previousSignatureVerification': before['signatureVerification'],
                      'previousAppCopy': str(previous_copy), 'normalQuitRequested': bool(before_quit),
                      'forcedTermination': False, 'launched': False}
            if before['signatureVerification'] == 'passed':
                record['rollbackCopy'] = str(previous_copy)
            elif 'signatureError' in before:
                record['previousSignatureError'] = before['signatureError']
            (EVIDENCE / 'install-result.json').write_text(json.dumps(record, indent=2) + '\n')
            print(json.dumps(record, indent=2))
    finally:
        if exchanged and staged.exists():
            exchange(staged, INSTALLED)
            exchanged = False
        if not exchanged and stage_root.exists():
            shutil.rmtree(stage_root)


if __name__ == '__main__':
    main()
