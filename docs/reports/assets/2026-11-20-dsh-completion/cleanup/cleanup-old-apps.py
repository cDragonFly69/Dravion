#!/usr/bin/env python3
"""Remove only individually identified obsolete Dravion bundles after installation succeeds."""
import argparse
import hashlib
import json
from pathlib import Path
import plistlib
import shutil
import subprocess

REPOSITORY = Path(__file__).resolve().parents[5]
INSTALLED = Path('/Applications/Dravion.app')
ASAR = Path('Contents/Resources/app.asar')
NATIVE = Path('Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost')
REGISTRAR = '/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister'


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def identity(path):
    if path.is_symlink() or not path.is_dir():
        raise ValueError('Expected an ordinary application bundle: ' + str(path))
    for ancestor in path.parents:
        if ancestor.is_symlink():
            raise ValueError('Refusing a symlinked application path')
    info = plistlib.loads((path / 'Contents/Info.plist').read_bytes())
    inode = path.stat()
    return {'path': str(path), 'build': info['CFBundleVersion'], 'bundleID': info['CFBundleIdentifier'],
            'asarSHA256': sha(path / ASAR), 'device': inode.st_dev, 'inode': inode.st_ino}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('plan', 'installation', 'report'):
        parser.add_argument('--' + name, type=Path, required=True)
    parser.add_argument('--apply', action='store_true')
    args = parser.parse_args()
    if args.report.exists():
        parser.error('Use a new cleanup report')
    installed = json.loads(args.installation.read_text())
    if installed['status'] != 'passed' or not installed['installedMatchesTestedPackage']:
        raise ValueError('A successful verified installation is required')
    current = identity(INSTALLED)
    if current['build'] != installed['build'] or current['asarSHA256'] != installed['appArchiveSHA256'] or sha(INSTALLED / NATIVE) != installed['nativeHostSHA256']:
        raise ValueError('The installed application no longer matches its verified identity')
    subprocess.run(['codesign', '--verify', '--deep', '--strict', str(INSTALLED)], check=True)
    plan = json.loads(args.plan.read_text())['bundles']
    replaced = Path(installed['backupPath'])
    old = identity(replaced)
    if old['build'] != installed['previousBuild'] or old['asarSHA256'] != installed['previousAppArchiveSHA256'] or sha(replaced / NATIVE) != installed['previousNativeHostSHA256']:
        raise ValueError('The replaced application changed')
    plan = [*plan, old]
    if len({item['path'] for item in plan}) != len(plan):
        raise ValueError('Duplicate cleanup targets')
    allowed = [REPOSITORY / 'apps/desktop-client/release', Path.home() / '.Trash']
    command_lines = subprocess.check_output(['ps', '-axo', 'command='], text=True, errors='replace').splitlines()
    for item in plan:
        path = Path(item['path'])
        if not path.is_absolute() or not any(path.is_relative_to(root) and path != root for root in allowed):
            raise ValueError('Application is outside the exact cleanup roots')
        if item['bundleID'] != current['bundleID'] or item['build'] == current['build'] or identity(path) != item:
            raise ValueError('Old application identity mismatch: ' + str(path))
        if any(line.strip().startswith(str(path) + '/') for line in command_lines):
            raise ValueError('Old application is still running: ' + str(path))
    report = {'status': 'planned', 'installed': current, 'targets': plan, 'registration': [], 'removed': [], 'trashEmptied': False}
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(report, indent=2) + '\n')
    if args.apply:
        try:
            for item in plan:
                path = Path(item['path'])
                if identity(path) != item:
                    raise ValueError('Application changed immediately before removal')
                registration = subprocess.run([REGISTRAR, '-u', str(path)], capture_output=True, text=True, timeout=10)
                receipt = {'path': str(path), 'exitCode': registration.returncode, 'stderr': registration.stderr}
                report['registration'].append(receipt)
                if registration.returncode:
                    # Bundles already in Trash may no longer have a LaunchServices entry.
                    registry = subprocess.run([REGISTRAR, '-dump'], check=True, capture_output=True, text=True, timeout=20)
                    if str(path) in registry.stdout:
                        raise ValueError('Old application remains registered after an unregister failure')
                    receipt['alreadyUnregistered'] = True
                shutil.rmtree(path)
                report['removed'].append(str(path))
                args.report.write_text(json.dumps(report, indent=2) + '\n')
            report['status'] = 'passed'
        except Exception as error:
            report.update(status='failed', error=str(error))
            raise
        finally:
            args.report.write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({'status': report['status'], 'targets': len(plan), 'removed': len(report['removed'])}))


if __name__ == '__main__':
    main()
