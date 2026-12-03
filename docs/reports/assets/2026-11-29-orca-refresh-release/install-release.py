"""Move the verified bundle into Applications without retaining a duplicate."""
import hashlib
import json
from pathlib import Path
import plistlib
import shutil
import subprocess

root = Path.cwd()
evidence = Path(__file__).resolve().parent
source = root / '.dravion/orca-refresh-release/package/mac-arm64/Dravion.app'
target = Path('/Applications/Dravion.app')
backup = Path('/Applications/Dravion-before-orca-refresh-20261129.app')
record = {'passed': False, 'sourcePath': str(source), 'installedPath': str(target)}


def verify_unused(path):
    result = subprocess.run(['lsof', '-nP', '+D', str(path)], capture_output=True, text=True, timeout=30)
    assert result.returncode in (0, 1) and not result.stdout.strip() and not result.stderr.strip(), f'Bundle in use or unknown: {path}'


def verify_source_can_move():
    result = subprocess.run(['lsof', '-nP', '-Fpfan', '+D', str(source)], capture_output=True, text=True, timeout=30)
    assert result.returncode in (0, 1) and not result.stderr.strip(), 'Source occupancy unknown'
    files = []
    pid = None
    current = None
    for line in result.stdout.splitlines():
        if line.startswith('p'):
            pid = int(line[1:])
        elif line.startswith('f'):
            current = {'pid': pid, 'fd': line[1:]}
            files.append(current)
        elif line[:1] in ('a', 'n') and current is not None:
            current[line[0]] = line[1:]
    old_bundles = json.loads((evidence / 'inventory-before.json').read_text())['bundles']
    allowed_readers = {row['path'] + '/Contents/MacOS/Dravion' for row in old_bundles
                       if row['path'] != str(target) and row['name'] == 'Dravion'}
    for file in files:
        command = subprocess.check_output(['ps', '-p', str(file['pid']), '-o', 'comm='], text=True).strip()
        assert command in allowed_readers and file['fd'].isdigit() and file.get('a') == 'r', file
        assert file.get('n') in {str(source / 'Contents/Resources/app.asar'),
                                 str(source / 'Contents/Resources/default_app.asar')}, file
    # Same-filesystem rename preserves these archive inodes and their open read handles.
    record['sourceArchiveReaders'] = files


def info(path):
    return plistlib.loads((path / 'Contents/Info.plist').read_bytes())


def verify(path):
    subprocess.run(['codesign', '--verify', '--deep', '--strict', str(path)], check=True, timeout=60)
    digest = hashlib.sha256((path / 'Contents/Resources/app.asar').read_bytes()).hexdigest()
    assert digest == package['appAsarSha256']
    assert info(path)['CFBundleShortVersionString'] == package['version']
    return digest


package = json.loads((evidence / 'package-result.json').read_text())
assert package['passed']
for name in ['package-contents', 'packaged-accounts', 'packaged-code-session', 'packaged-code-exit']:
    check = json.loads((evidence / 'verification' / (name + '.result.json')).read_text())
    assert check['exitCode'] == 0 and not check['timedOut'], name
assert source.is_dir() and not source.is_symlink()
assert target.is_dir() and not target.is_symlink() and not backup.exists()
assert info(target)['CFBundleIdentifier'] == 'ai.dravion.desktop.universal'
verify(source)
verify_source_can_move()
verify_unused(target)
record['previousVersion'] = info(target)['CFBundleShortVersionString']
record['previousAllocatedKiB'] = int(subprocess.check_output(['du', '-sk', str(target)], text=True).split()[0])
try:
    target.rename(backup)
    record['backupCreated'] = True
    try:
        source.rename(target)
    except OSError:
        backup.rename(target)
        record['backupRestored'] = True
        raise
    record['appAsarSha256'] = verify(target)
    record['version'] = info(target)['CFBundleShortVersionString']
    verify_unused(backup)
    subprocess.run(['/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister', '-u', str(backup)], check=True, timeout=30)
    shutil.rmtree(backup)
    record['oldInstallationDeleted'] = not backup.exists()
    record['sourceCopyRemoved'] = not source.exists()
    record['passed'] = True
finally:
    (evidence / 'installation.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps(record))
