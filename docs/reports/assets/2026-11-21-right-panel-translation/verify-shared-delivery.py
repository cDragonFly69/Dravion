"""Verify the shared installed package and copy its sidebar evidence into this report."""
import argparse
import datetime
import hashlib
import json
import os
from pathlib import Path
import plistlib
import shutil
import subprocess

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--package', type=Path, required=True)
parser.add_argument('--installation', type=Path, required=True)
parser.add_argument('--smoke', type=Path, required=True)
parser.add_argument('--translation', type=Path, required=True)
args = parser.parse_args()
root = args.root.resolve()
evidence = Path(__file__).resolve().parent
read = lambda path: json.loads(path.read_text())
sha = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
relative = lambda path: str(path.resolve().relative_to(root))
build = read(args.package / 'build.json')
installation = read(args.installation)
assert installation['status'] == 'passed'
assert installation['installedMatchesTestedPackage']
assert all(installation['preserved'].values())
assert installation['appArchiveSHA256'] == build['appArchiveSHA256']

current_path = evidence / 'source-at-delivery.json'
subprocess.run(['python3', str(root / 'scripts/desktop-source-fingerprint.py'),
                '--root', str(root), '--output', str(current_path)], check=True)
current = read(current_path)
expected = read(args.package / 'source-after-build.json')
changed = sorted(path for path in current['files'].keys() | expected['files'].keys()
                 if current['files'].get(path) != expected['files'].get(path))
assert not changed, {'sourceChangesSincePackage': changed}
review = read(evidence / 'reviewed-sources.json')['sha256']
# Translation behavior is owned by the concurrent shared delivery and has its own tests.
sidebar = {path: value for path, value in review.items()
           if path != 'apps/desktop-client/renderer/translation.tsx'}
assert all(expected['files'].get(path) == value for path, value in sidebar.items())

installed = Path('/Applications/Dravion.app')
info = plistlib.loads((installed / 'Contents/Info.plist').read_bytes())
assert info['CFBundleVersion'] == build['build']
assert sha(installed / 'Contents/Resources/app.asar') == build['appArchiveSHA256']
assert sha(installed / 'Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost') == build['nativeHostSHA256']
subprocess.run(['codesign', '--verify', '--deep', '--strict', str(installed)], check=True)
smoke = read(args.smoke / 'result.json')
assert smoke['result'] == 'passed' and smoke['packaged'] and smoke['suite'] == 'right-panel'
assert read(args.translation)['passed']

cleanup = read(args.smoke / 'fixture-cleanup.json')
assert cleanup['graceful'] and cleanup['fixtureRemoved'] and cleanup['businessDataRemoved']
assert not Path(cleanup['fixtureDirectory']).exists()
for pid in [cleanup['pid'], *cleanup['ownedTerminalPIDs']]:
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        continue
    raise AssertionError(f'Owned fixture process is still present: {pid}')
port = subprocess.run(['lsof', '-tiTCP:' + str(cleanup['debuggingPort']), '-sTCP:LISTEN'],
                      capture_output=True, text=True)
assert port.returncode == 1 and not port.stdout.strip(), port.stdout

output = evidence / 'packaged-final'
output.mkdir(exist_ok=True)
names = ['result.json', 'fixture-cleanup.json', 'right-panel-geometry.json', 'runner-inputs.json',
         'collapsed-light.png', 'files-light.png', 'network-light.png', 'network-dark.png',
         'panel-small.png', 'terminal-light.png', 'translation-enabled.png']
copied = []
for name in names:
    source, target = args.smoke / name, output / name
    if target.exists():
        assert sha(source) == sha(target), f'Existing evidence differs: {target}'
    else:
        shutil.copyfile(source, target)
    copied.append({'file': relative(target), 'source': relative(source), 'sha256': sha(target)})

record = {
    'verifiedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'status': 'passed', 'sharedPackageEvidence': relative(args.package / 'build.json'),
    'sharedInstallationEvidence': relative(args.installation),
    'sharedTranslationEvidence': relative(args.translation),
    'installedBuild': build['build'], 'appArchiveSHA256': build['appArchiveSHA256'],
    'nativeHostSHA256': build['nativeHostSHA256'], 'sourceInputCount': len(expected['files']),
    'sourceInputSHA256': expected['combined'], 'sourceChangesSincePackage': changed,
    'reviewedSidebarAndIntegrationSourcesMatch': len(sidebar),
    'strictSignatureVerified': True, 'businessDataPreserved': True,
    'fixtureProcessesExited': True, 'debuggingPortClosed': True,
    'didReinstallOrRepeatSharedSmoke': False, 'copiedEvidence': copied,
}
(evidence / 'shared-delivery.json').write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({key: value for key, value in record.items() if key != 'copiedEvidence'}, ensure_ascii=False))
