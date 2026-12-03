"""Install the measured bundle, launch its desktop entry, and clean the superseded build."""
import json
import runpy
import shutil
import sys
import tempfile
import time
from contextlib import contextmanager
from pathlib import Path

evidence = Path(__file__).resolve().parent
previous = evidence.parent / '2026-11-30-tavro-install-cleanup'
root = evidence.parents[3]
candidate = root / '.dravion/provider-effort-picker/package/mac-arm64/Tavro.app'
installed = Path('/Applications/Tavro.app')
desktop = Path.home() / 'Desktop/Tavro.app'
sys.dont_write_bytecode = True
sys.path.insert(0, str(previous))
from clean import open_paths, scan_app_locations

installer = runpy.run_path(str(previous / 'install.py'))
run = installer['run']
verify = installer['verify_copy']
exchange = installer['exchange']
main_pids = installer['main_pids']


def read(path):
    return json.loads(path.read_text())


def write(name, record):
    output = evidence / name
    temp = output.with_suffix('.writing')
    temp.write_text(json.dumps(record, indent=2, ensure_ascii=False) + '\n')
    temp.replace(output)


def quit_installed(helper):
    request = json.loads(run([str(helper), 'quit']))
    for _ in range(80):
        if not main_pids():
            return request
        time.sleep(0.25)
    raise RuntimeError('Tavro is still running after a normal quit request.')


@contextmanager
def application_monitor():
    with tempfile.TemporaryDirectory(prefix='tavro-toolbar-install-') as temp:
        helper = Path(temp) / 'application'
        run(['/usr/bin/swiftc', '-module-cache-path', str(Path(temp) / 'module-cache'),
             str(previous / 'application.swift'), '-o', str(helper)], timeout=120)
        yield helper


def replace(current, old):
    assert candidate.resolve() == candidate and installed.resolve() == installed
    assert current['passed']
    checks = read(evidence / 'final-native-effort/result.json')
    assert checks['passed'] and checks['launch']['version'] == current['version']
    ui = read(evidence / 'final-packaged-ui-v2/result.json')
    assert ui['passed'] and ui['launch']['version'] == current['version']
    assert not ui['cleanup']['remaining'] and ui['temporaryRemoved']
    assert desktop.is_symlink() and desktop.resolve() == installed
    assert candidate.stat().st_dev == installed.stat().st_dev
    verify(candidate, current)
    info = json.loads(run(['/usr/bin/plutil', '-convert', 'json', '-o', '-', str(installed / 'Contents/Info.plist')]))
    old_version = info['CFBundleShortVersionString']
    old_hash = __import__('hashlib').sha256((installed / 'Contents/Resources/app.asar').read_bytes()).hexdigest()
    assert info['CFBundleIdentifier'] == 'com.stablyai.tavro'
    assert old_hash != current['appAsarSha256']
    run(['/usr/bin/codesign', '--verify', '--deep', '--strict', str(installed)])
    record = {'app': str(installed), 'shortcut': str(desktop), 'oldVersion': old_version,
              'oldAppAsarSha256': old_hash,
              'version': current['version'], 'appAsarSha256': current['appAsarSha256'], 'opened': False}
    with application_monitor() as helper:
        record['previousPids'] = main_pids()
        write('replacement-attempt.json', record)
        try:
            record['quitRequested'] = quit_installed(helper) if record['previousPids'] else []
        except Exception as error:
            record['failure'] = str(error)
            record['remainingPids'] = main_pids()
            write('replacement-attempt.json', record)
            raise
        exchange(candidate, installed)
        try:
            verify(installed, current)
        except Exception:
            exchange(candidate, installed)
            raise
    record['previousBundleRetainedAt'] = str(candidate)
    write('replacement.json', record)
    print(json.dumps(record, ensure_ascii=False))


def launch(current, old):
    record = read(evidence / 'replacement.json')
    assert record['version'] == current['version']
    assert desktop.is_symlink() and desktop.resolve() == installed
    verify(installed, current)
    with application_monitor() as helper:
        run(['/usr/bin/open', str(desktop)])
        deadline = time.monotonic() + 45
        while time.monotonic() < deadline:
            record['running'] = json.loads(run([str(helper), 'state']))
            if any(app['visibleWindows'] > 0 for app in record['running']):
                record['opened'] = True
                break
            time.sleep(0.5)
        if not record['opened']:
            raise RuntimeError('The installed Tavro has no visible window.')
    write('installation.json', record)
    print(json.dumps(record, ensure_ascii=False))


def clean(current, old):
    record = read(evidence / 'installation.json')
    assert record['opened'] and record['version'] == current['version'] and main_pids()
    assert desktop.is_symlink() and desktop.resolve() == installed
    verify(installed, current)
    old_info = json.loads(run(['/usr/bin/plutil', '-convert', 'json', '-o', '-', str(candidate / 'Contents/Info.plist')]))
    assert old_info['CFBundleIdentifier'] == 'com.stablyai.tavro'
    assert old_info['CFBundleShortVersionString'] == record['oldVersion']
    old_hash = __import__('hashlib').sha256((candidate / 'Contents/Resources/app.asar').read_bytes()).hexdigest()
    assert old_hash == record['oldAppAsarSha256']
    run(['/usr/bin/codesign', '--verify', '--deep', '--strict', str(candidate)])
    package = candidate.parent.parent
    assert package.resolve() == root / '.dravion/provider-effort-picker/package'
    assert candidate.resolve() == candidate
    assert {p.name for p in package.iterdir()} <= {'mac-arm64', 'builder-debug.yml'}
    assert list(candidate.parent.iterdir()) == [candidate]
    assert not open_paths([str(package)]), 'The old package is in use'
    shutil.rmtree(package)
    locations = scan_app_locations()
    assert locations['bundles'] == [str(installed)], locations
    assert all(entry['target'] == str(installed) for entry in locations['shortcuts'])
    assert desktop.resolve() == installed
    write('cleanup.json', {'removed': str(package), 'removedVersion': record['oldVersion'],
                           'remaining': locations, 'version': current['version']})
    print(json.dumps(locations))


if __name__ == '__main__':
    action = {'replace': replace, 'open': launch, 'cleanup': clean}[sys.argv[1]]
    action(read(evidence / 'package-result.json'),
           read(evidence.parent / '2026-11-30-compact-picker-triggers/package-result.json'))
