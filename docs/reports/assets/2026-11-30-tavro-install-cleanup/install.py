"""Reinstall the exact tested bundle on one volume, then open its desktop shortcut."""
import ctypes
import json
import os
import plistlib
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

sys.dont_write_bytecode = True
from clean import EVIDENCE, INSTALLED, dump, latest, sha


def run(args, timeout=60):
    return subprocess.run(args, check=True, capture_output=True, text=True, timeout=timeout).stdout


def main_pids():
    executable = str(INSTALLED / 'Contents/MacOS/Tavro')
    pairs = (line.split(maxsplit=1) for line in run(['/bin/ps', '-axo', 'pid=,comm=']).splitlines())
    return [int(row[0]) for row in pairs if len(row) == 2 and row[1] == executable]


def verify_copy(app, receipt):
    info = plistlib.loads((app / 'Contents/Info.plist').read_bytes())
    assert info['CFBundleShortVersionString'] == receipt['version']
    assert sha(app / 'Contents/Resources/app.asar') == receipt['appAsarSha256']
    run(['/usr/bin/codesign', '--verify', '--deep', '--strict', str(app)])
    details = subprocess.run(['/usr/bin/codesign', '-dv', '--verbose=4', str(app)],
                             capture_output=True, text=True, check=True).stderr
    assert 'CDHash=' + receipt['signing']['cdhash'] + '\n' in details


def exchange(left, right):
    swap = ctypes.CDLL('/usr/lib/libSystem.B.dylib', use_errno=True).renamex_np
    swap.argtypes = [ctypes.c_char_p, ctypes.c_char_p, ctypes.c_uint]
    if swap(os.fsencode(left), os.fsencode(right), 0x00000002) != 0:
        error = ctypes.get_errno()
        raise OSError(error, os.strerror(error))


def main():
    receipt = latest(check_signature=True)
    shortcut = Path.home() / 'Desktop/Tavro.app'
    if os.path.lexists(shortcut):
        assert shortcut.is_symlink() and shortcut.resolve() == INSTALLED, 'Desktop entry changed'
    record = {'version': receipt['version'], 'sha256': receipt['appAsarSha256'], 'app': str(INSTALLED),
              'shortcut': str(shortcut), 'reinstalled': False, 'opened': False}
    try:
        with tempfile.TemporaryDirectory(prefix='tavro-reinstall-check-') as helper_dir:
            helper = Path(helper_dir) / 'application'
            run(['/usr/bin/swiftc', '-module-cache-path', str(Path(helper_dir) / 'module-cache'),
                 str(EVIDENCE / 'application.swift'), '-o', str(helper)], timeout=120)
            staging = Path(tempfile.mkdtemp(prefix='.Tavro-install-', dir=INSTALLED.parent))
            clone = staging / 'Tavro.app'
            safe_to_remove = True
            try:
                run(['/usr/bin/ditto', str(INSTALLED), str(clone)], timeout=180)
                verify_copy(clone, receipt)
                record['previousPids'] = main_pids()
                if record['previousPids']:
                    record['quit'] = json.loads(run([str(helper), 'quit']))
                    deadline = time.monotonic() + 20
                    while main_pids() and time.monotonic() < deadline:
                        time.sleep(0.25)
                if main_pids():
                    raise RuntimeError('The installed app has not completed its normal quit.')
                exchange(clone, INSTALLED)
                safe_to_remove = False
                try:
                    verify_copy(INSTALLED, receipt)
                except Exception:
                    exchange(clone, INSTALLED)
                    safe_to_remove = True
                    raise
                safe_to_remove = True
                record['reinstalled'] = True
            finally:
                if safe_to_remove:
                    shutil.rmtree(staging)
            if not os.path.lexists(shortcut):
                shortcut.symlink_to(INSTALLED, target_is_directory=True)
            assert shortcut.is_symlink() and shortcut.resolve() == INSTALLED
            run(['/usr/bin/open', str(shortcut)])
            deadline = time.monotonic() + 40
            while True:
                record['running'] = json.loads(run([str(helper), 'state']))
                if any(row['visibleWindows'] > 0 for row in record['running']):
                    break
                if time.monotonic() >= deadline:
                    raise RuntimeError('No visible window from the installed Tavro was observed.')
                time.sleep(0.5)
            record['opened'] = True
    finally:
        dump('install-result.json', record)
        print(json.dumps(record))


if __name__ == '__main__':
    main()
