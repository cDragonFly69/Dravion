"""Normally quit Tavro, atomically install the verified bundle, and verify its window."""
import argparse
import hashlib
import json
import plistlib
import runpy
import sys
import tempfile
import time
from pathlib import Path

sys.dont_write_bytecode = True
evidence = Path(__file__).resolve().parent
root = evidence.parents[3]
previous = evidence.parent / '2026-11-30-tavro-install-cleanup'
sys.path.insert(0, str(previous))
installer = runpy.run_path(str(previous / 'install.py'))
run = installer['run']
verify_copy = installer['verify_copy']
exchange = installer['exchange']
main_pids = installer['main_pids']
installed = Path('/Applications/Tavro.app')


def write(record):
    target = evidence / 'installation.json'
    temporary = target.with_suffix('.writing')
    temporary.write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n')
    temporary.replace(target)


def install(candidate, *, reopen=True, backup=None, expected_version=None):
    receipt = json.loads((evidence / 'package-result.json').read_text())
    assert receipt['passed'] and candidate == Path(receipt['app'])
    assert candidate.resolve() == candidate and installed.resolve() == installed
    assert candidate.stat().st_dev == installed.stat().st_dev
    verify_copy(candidate, receipt)
    info = plistlib.loads((installed / 'Contents/Info.plist').read_bytes())
    assert info['CFBundleIdentifier'] == 'com.stablyai.tavro'
    assert info['CFBundleShortVersionString'] != receipt['version']
    if expected_version is not None:
        assert info['CFBundleShortVersionString'] == expected_version, 'Installed version changed; inspect before replacing.'
    run(['/usr/bin/codesign', '--verify', '--deep', '--strict', str(installed)])
    shortcut = Path.home() / 'Desktop/Tavro.app'
    assert shortcut.is_symlink() and shortcut.resolve() == installed
    backup = backup or root / '.dravion/model-picker-fidelity/previous-Tavro.app'
    assert not backup.exists()
    record = {
        'app': str(installed), 'shortcut': str(shortcut),
        'oldVersion': info['CFBundleShortVersionString'],
        'oldAppAsarSha256': hashlib.sha256(
            (installed / 'Contents/Resources/app.asar').read_bytes()).hexdigest(),
        'version': receipt['version'], 'appAsarSha256': receipt['appAsarSha256'],
        'replaced': False, 'opened': False,
    }
    try:
        with tempfile.TemporaryDirectory(prefix='tavro-effort-install-') as temporary:
            helper = Path(temporary) / 'application'
            run(['/usr/bin/swiftc', '-module-cache-path', str(Path(temporary) / 'module-cache'),
                 str(previous / 'application.swift'), '-o', str(helper)], timeout=120)
            record['previousPids'] = main_pids()
            write(record)
            if record['previousPids']:
                record['quitRequested'] = json.loads(run([str(helper), 'quit']))
                deadline = time.monotonic() + 20
                while main_pids() and time.monotonic() < deadline:
                    time.sleep(0.25)
            if main_pids():
                raise RuntimeError('Tavro did not complete its normal quit; installation stopped.')
            record['oldProcessExited'] = True
            exchange(candidate, installed)
            try:
                verify_copy(installed, receipt)
            except Exception:
                exchange(candidate, installed)
                record['rolledBack'] = True
                raise
            record['replaced'] = True
            candidate.rename(backup)
            record['previousBundleRetainedAt'] = str(backup)
            write(record)
            if not reopen:
                record['reopenRequired'] = True
                return
            run(['/usr/bin/open', str(shortcut)])
            deadline = time.monotonic() + 45
            stable_since = None
            stable_pid = None
            while time.monotonic() < deadline:
                running = json.loads(run([str(helper), 'state']))
                visible = [row for row in running if row['visibleWindows'] > 0]
                if len(visible) == 1 and visible[0]['pid'] not in record['previousPids']:
                    if stable_pid != visible[0]['pid']:
                        stable_pid = visible[0]['pid']
                        stable_since = time.monotonic()
                    if time.monotonic() - stable_since >= 10:
                        record['running'] = running
                        record['visibleWindowStableSeconds'] = round(time.monotonic() - stable_since, 2)
                        record['opened'] = True
                        break
                else:
                    stable_since = None
                    stable_pid = None
                time.sleep(0.5)
            if not record['opened']:
                raise RuntimeError('No stable visible window from the new installed Tavro was observed.')
            verify_copy(installed, receipt)
    except Exception as error:
        record['failure'] = str(error)
        raise
    finally:
        write(record)
        print(json.dumps(record, ensure_ascii=False))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('candidate', type=Path)
    parser.add_argument('--evidence', type=Path)
    parser.add_argument('--backup', type=Path)
    parser.add_argument('--expected-version')
    parser.add_argument('--no-open', action='store_true')
    args = parser.parse_args()
    if args.evidence is not None:
        evidence = args.evidence.resolve()
    install(args.candidate.resolve(), reopen=not args.no_open,
            backup=args.backup.resolve() if args.backup else None,
            expected_version=args.expected_version)
