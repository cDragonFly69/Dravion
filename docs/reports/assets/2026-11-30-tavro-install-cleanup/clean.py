"""Inventory Tavro distributions, then remove exactly one reviewed group of old artifacts."""
import argparse
import hashlib
import json
import os
import plistlib
import shutil
import subprocess
import tempfile
import zipfile
from pathlib import Path

EVIDENCE = Path(__file__).resolve().parent
ROOT = EVIDENCE.parents[3]
WORK = ROOT / '.dravion'
INSTALLED = Path('/Applications/Tavro.app')
REFERENCE = EVIDENCE.parent / '2026-11-29-model-picker-reference'
SUPPORT = Path.home() / 'Library/Application Support'
TEMP_RELEASE = Path('/private/tmp/dravion-picker-release-4js1bhz8')
OLD_HOST = Path('/private/tmp/dravion-learning-robustness-build-20261114')
APP_ID = 'com.stablyai.orca'
GROUPS = ('builds', 'installed', 'archives')


def sha(file):
    with file.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def dump(name, value):
    target = EVIDENCE / name
    temporary = target.with_suffix('.writing')
    temporary.write_text(json.dumps(value, indent=2, ensure_ascii=False) + '\n')
    temporary.replace(target)


def latest(check_signature=False):
    receipt = json.loads((REFERENCE / 'package-result.json').read_text())
    info = plistlib.loads((INSTALLED / 'Contents/Info.plist').read_bytes())
    assert receipt['passed'] and info['CFBundleExecutable'] == 'Tavro'
    assert info['CFBundleIdentifier'] == APP_ID and info['CFBundleShortVersionString'] == receipt['version']
    assert sha(INSTALLED / 'Contents/Resources/app.asar') == receipt['appAsarSha256']
    if check_signature:
        subprocess.run(['/usr/bin/codesign', '--verify', '--deep', '--strict', str(INSTALLED)], check=True)
        signature = subprocess.run(['/usr/bin/codesign', '-dv', '--verbose=4', str(INSTALLED)],
                                   check=True, capture_output=True, text=True).stderr
        assert 'CDHash=' + receipt['signing']['cdhash'] + '\n' in signature
    return receipt


def local_app(app):
    assert app.resolve() == app and app != INSTALLED
    info = plistlib.loads((app / 'Contents/Info.plist').read_bytes())
    version = info['CFBundleShortVersionString']
    assert info['CFBundleIdentifier'] == APP_ID and info['CFBundleExecutable'] in {'Dravion', 'Tavro'}
    assert version.startswith('1.4.214-local.') and version != latest_version
    return {'app': str(app), 'version': version, 'asarSha256': sha(app / 'Contents/Resources/app.asar')}


def app_archive(file):
    with zipfile.ZipFile(file) as archive:
        names = [n for n in archive.namelist() if not n.startswith('__MACOSX/')]
        if {n.split('/')[0] for n in names} != {'Dravion.app'}:
            return None
        if any(n.lower().endswith(('.sqlite', '.sqlite-wal', '.db', '.pem', '/auth.json', '/.env')) for n in names):
            return None
        plist = 'Dravion.app/Contents/Info.plist'
        assert archive.getinfo(plist).file_size < 2**20
        info = plistlib.loads(archive.read(plist))
        assert info['CFBundleIdentifier'] in {'ai.dravion.desktop.universal', 'local.relay.native'}
        return {'bundleId': info['CFBundleIdentifier'], 'version': info.get('CFBundleShortVersionString'),
                'archiveSha256': sha(file)}


def inventory(group=None):
    rows = []

    def add(path, category, kind, details=None):
        if group and group != category:
            return
        assert path.resolve() == path and path != INSTALLED and path.exists()
        stat = path.stat()
        row = {'path': str(path), 'group': category, 'kind': kind, 'dev': stat.st_dev, 'inode': stat.st_ino}
        if details:
            row.update(details)
        rows.append(row)

    if group in (None, 'builds'):
        for package in sorted(WORK.glob('*/package')):
            assert package.resolve() == package
            entries = {p.name for p in package.iterdir()}
            assert entries <= {'mac-arm64', 'builder-debug.yml'} and 'mac-arm64' in entries, package
            arm = package / 'mac-arm64'
            assert arm.resolve() == arm
            apps = list(arm.iterdir())
            assert len(apps) <= 1 and all(p.name in {'Tavro.app', 'Dravion.app'} for p in apps)
            add(package, 'builds', 'electron-builder output', local_app(apps[0]) if apps else None)
        backups = [*WORK.glob('*/previous-Tavro.app'), *WORK.glob('*/previous-installed/Dravion.app')]
        for app in sorted(backups):
            add(app, 'builds', 'previous installation copy', local_app(app))
        outputs = [WORK / 'full-acceptance/app/out', WORK / 'code-command-readiness/out',
                   TEMP_RELEASE / 'out', OLD_HOST / 'platforms/desktop/.build',
                   Path('/private/tmp/dravion-conversation-tabs-isolated.zBUAOn/apps/desktop-client/dist')]
        outputs.extend(sorted((TEMP_RELEASE / 'native').glob('*/.build')))
        for path in outputs:
            if path.exists():
                add(path, 'builds', 'historical compiled output')
        shell = OLD_HOST / 'apps/desktop-client/resources/Dravion Desktop Host.app'
        if shell.exists():
            assert all(f.is_dir() or (f.is_symlink() and not f.exists() and f.resolve().is_relative_to(shell))
                       for f in shell.rglob('*'))
            add(shell, 'builds', 'historical bundle shell with dangling internal links')
        helper = ROOT / 'native/computer-use-macos/.build/x86_64-apple-macosx/release/Orca Computer Use.app'
        if helper.exists():
            replacement = helper.with_name('Tavro Computer Use.app')
            for bundle in (helper, replacement):
                meta = plistlib.loads((bundle / 'Contents/Info.plist').read_bytes())
                assert meta['CFBundleIdentifier'] == APP_ID + '.computer-use'
            add(helper, 'builds', 'superseded generated helper')
    if group in (None, 'installed'):
        for name in ('Dravion.app', '.Dravion-code-bridge-20261129.app'):
            app = INSTALLED.parent / name
            if app.exists():
                add(app, 'installed', 'former system installation', local_app(app))
    if group in (None, 'archives'):
        roots = [SUPPORT / 'Dravion Backups', SUPPORT / 'DravionBackups', SUPPORT / 'RelayNative/backups']
        for root in roots:
            for archive in sorted(root.rglob('Dravion*.zip')):
                details = app_archive(archive)
                if details:
                    add(archive, 'archives', 'standalone application ZIP', details)
    return rows


def open_paths(paths):
    result = subprocess.run(['/usr/sbin/lsof', '-nP', '-w', '-Fpn'], capture_output=True,
                            text=True, errors='replace', check=True, timeout=60)
    busy = {p: set() for p in paths}
    pid = None
    for line in result.stdout.splitlines():
        if line.startswith('p') and line[1:].isdigit():
            pid = int(line[1:])
        elif line.startswith('n/'):
            name = line[1:]
            for target in paths:
                if name == target or name.startswith(target + '/'):
                    busy[target].add(pid)
    return {p: sorted(v) for p, v in busy.items() if v}


def scan_app_locations():
    roots = [ROOT, INSTALLED.parent, Path.home() / 'Applications', Path.home() / 'Desktop',
             Path.home() / 'Downloads', Path.home() / '.Trash',
             Path.home() / 'Library/Mobile Documents/com~apple~CloudDocs/Desktop',
             SUPPORT / 'Dravion Backups', SUPPORT / 'DravionBackups']
    for tmp in (Path('/private/tmp'), Path(tempfile.gettempdir()).resolve()):
        roots.extend(p for p in tmp.iterdir() if p.is_dir() and not p.is_symlink() and
                     p.name.lower().startswith(('tavro-', 'dravion-')))
    ignored = {'.git', '.worktrees', '.pnpm-store', 'node_modules', 'legacy-local-state',
               'profiles', 'home', 'user-data', 'User Data', 'sessions'}
    apps, shortcuts = [], []
    for root in roots:
        if not root.is_dir():
            continue
        for here, dirs, _ in os.walk(root):
            folder = Path(here)
            for name in list(dirs):
                path = folder / name
                if name.lower().endswith('.app'):
                    dirs.remove(name)
                    if name.lower() in {'tavro.app', 'dravion.app', 'previous-tavro.app', 'previous-dravion.app'} or name.startswith('.Dravion-'):
                        if path.is_symlink():
                            shortcuts.append({'path': str(path), 'target': str(path.resolve())})
                        else:
                            apps.append(str(path))
                elif name in ignored or path.is_symlink():
                    dirs.remove(name)
    return {'bundles': sorted(set(apps)), 'shortcuts': shortcuts}


def apply(group):
    plan = json.loads((EVIDENCE / 'plan.json').read_text())
    planned = {row['path']: row for row in plan['entries'] if row['group'] == group}
    candidates = inventory(group)
    in_use = open_paths([row['path'] for row in candidates])
    record_file = f'{group}-result.json'
    record_path = EVIDENCE / record_file
    record = json.loads(record_path.read_text()) if record_path.exists() else {'removed': []}
    record['inUse'] = in_use
    removed_paths = {item['path'] for item in record['removed']}
    for row in candidates:
        path = Path(row['path'])
        assert row == {k: v for k, v in planned[str(path)].items() if k != 'allocatedKiB'}, path
        assert row['path'] not in removed_paths
        if row['path'] in in_use:
            continue
        stat = path.stat()
        assert (stat.st_dev, stat.st_ino) == (row['dev'], row['inode']) and path.resolve() == path
        if path.is_file():
            path.unlink()
        else:
            shutil.rmtree(path)
        assert not path.exists()
        record['removed'].append(planned[str(path)])
        dump(record_file, record)
    record['remaining'] = [path for path in planned if Path(path).exists()]
    dump(record_file, record)
    print(json.dumps({'group': group, 'removed': len(record['removed']), 'inUse': in_use,
                      'remaining': record['remaining']}))
    return int(bool(record['remaining']))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('operation', choices=('plan', 'verify', *GROUPS))
    op = parser.parse_args().operation
    receipt = latest(check_signature=op != 'plan')
    latest_version = receipt['version']
    if op == 'plan':
        entries = inventory()
        for row in entries:
            row['allocatedKiB'] = int(subprocess.check_output(['/usr/bin/du', '-sk', row['path']]).split()[0])
        assert not (EVIDENCE / 'plan.json').exists(), 'Keep the original inventory'
        dump('plan.json', {'keep': str(INSTALLED), 'version': latest_version,
                           'freeBytesBefore': shutil.disk_usage(ROOT).free, 'entries': entries})
        print(json.dumps({g: sum(r['group'] == g for r in entries) for g in GROUPS}))
    elif op == 'verify':
        remaining = inventory()
        installed = json.loads((EVIDENCE / 'install-result.json').read_text())
        assert installed['opened'] and installed['reinstalled'] and installed['version'] == latest_version
        locations = scan_app_locations()
        assert locations['bundles'] == [str(INSTALLED)], locations
        assert {'path': str(Path.home() / 'Desktop/Tavro.app'), 'target': str(INSTALLED)} in locations['shortcuts']
        assert all(row['target'] == str(INSTALLED) for row in locations['shortcuts'])
        dump('verification.json', {'remaining': remaining, 'installed': str(INSTALLED),
             'version': latest_version, 'appAsarSha256': receipt['appAsarSha256'],
             'freeBytesAfter': shutil.disk_usage(ROOT).free, 'signed': True, 'scan': locations})
        print(json.dumps({'remaining': len(remaining), 'installed': str(INSTALLED)}))
        raise SystemExit(int(bool(remaining)))
    else:
        raise SystemExit(apply(op))
