"""Remove inventoried obsolete Tavro bundles after verifying the running installation."""
import argparse
import json
import plistlib
import runpy
import shutil
import sys
from pathlib import Path

sys.dont_write_bytecode = True
EVIDENCE = Path(__file__).resolve().parent
ROOT = EVIDENCE.parents[3]
PREVIOUS = EVIDENCE.parent / '2026-11-30-tavro-install-cleanup'
sys.path.insert(0, str(PREVIOUS))
from clean import open_paths, scan_app_locations, sha

installer = runpy.run_path(str(EVIDENCE / 'install.py'))
INSTALLED = Path('/Applications/Tavro.app')
APP_IDS = {'com.stablyai.tavro', 'com.stablyai.orca'}
OUTPUT_ENTRIES = {'mac-arm64', 'builder-debug.yml', 'builder-effective-config.yaml'}


def read(name):
    return json.loads((EVIDENCE / name).read_text())


def save(name, value):
    installer['write'](name, value)


def verify_installation():
    receipt = read('package-result.json')
    installation = read('installation.json')
    assert receipt['passed'] and installation['opened']
    assert installation['version'] == receipt['version']
    assert installation['appAsarSha256'] == receipt['appAsarSha256']
    assert installer['main_pids'](), 'The new installation is not running'
    assert (Path.home() / 'Desktop/Tavro.app').resolve() == INSTALLED
    installer['verify'](INSTALLED, receipt)
    return receipt


def inspect_bundle(name):
    app = Path(name)
    assert app.resolve() == app and app != INSTALLED
    allowed = app.is_relative_to(ROOT / '.dravion') or app.is_relative_to(ROOT / 'dist')
    allowed |= app.is_relative_to('/private/tmp') and app.parts[3].startswith('dravion-macos-candidate-')
    assert allowed, f'Unreviewed location: {app}'
    info = plistlib.loads((app / 'Contents/Info.plist').read_bytes())
    assert info['CFBundleIdentifier'] in APP_IDS
    assert info['CFBundleExecutable'] in {'Tavro', 'Dravion'}
    target = app
    if app.parent.name == 'mac-arm64':
        output = app.parent.parent
        if ({p.name for p in app.parent.iterdir()} <= {'Tavro.app', 'version'}
                and {p.name for p in output.iterdir()} <= OUTPUT_ENTRIES):
            target = output
    assert target.resolve() == target and not target.is_symlink()
    stat = target.stat()
    return {'path': str(target), 'app': str(app), 'device': stat.st_dev, 'inode': stat.st_ino,
            'version': info['CFBundleShortVersionString'], 'bundleId': info['CFBundleIdentifier'],
            'appAsarSha256': sha(app / 'Contents/Resources/app.asar')}


def plan():
    receipt = verify_installation()
    assert not (EVIDENCE / 'final-cleanup-plan.json').exists(), 'Keep the original cleanup inventory'
    entries = [inspect_bundle(p) for p in scan_app_locations()['bundles'] if p != str(INSTALLED)]
    paths = [row['path'] for row in entries]
    assert len(set(paths)) == len(paths)
    busy = open_paths(paths)
    assert not busy, f'Old artifacts are still open: {busy}'
    save('final-cleanup-plan.json', {'keep': str(INSTALLED), 'version': receipt['version'],
         'freeBytesBefore': shutil.disk_usage(ROOT).free, 'entries': entries})
    print(json.dumps({'obsoleteBundles': len(entries), 'paths': paths}))


def apply():
    receipt = verify_installation()
    plan = read('final-cleanup-plan.json')
    assert plan['version'] == receipt['version']
    output = EVIDENCE / 'final-cleanup-result.json'
    result = read(output.name) if output.exists() else {'removed': [], 'version': receipt['version']}
    removed = {row['path'] for row in result['removed']}
    pending = [row for row in plan['entries'] if row['path'] not in removed]
    for row in pending:
        assert inspect_bundle(row['app']) == row, f'Artifact changed since inventory: {row["path"]}'
    busy = open_paths([row['path'] for row in pending])
    assert not busy, f'Old artifacts are still open: {busy}'
    for row in pending:
        assert inspect_bundle(row['app']) == row
        shutil.rmtree(row['path'])
        result['removed'].append(row)
        save(output.name, result)
    result['remaining'] = [row['path'] for row in plan['entries'] if Path(row['path']).exists()]
    result['freeBytesAfter'] = shutil.disk_usage(ROOT).free
    save(output.name, result)
    verify()


def verify():
    receipt = verify_installation()
    locations = scan_app_locations()
    assert locations['bundles'] == [str(INSTALLED)], locations
    assert all(row['target'] == str(INSTALLED) for row in locations['shortcuts'])
    result = {'passed': True, 'version': receipt['version'],
              'appAsarSha256': receipt['appAsarSha256'], 'locations': locations}
    save('final-cleanup-verification.json', result)
    print(json.dumps(result))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('action', choices=['plan', 'apply', 'verify'])
    args = parser.parse_args()
    {'plan': plan, 'apply': apply, 'verify': verify}[args.action]()
