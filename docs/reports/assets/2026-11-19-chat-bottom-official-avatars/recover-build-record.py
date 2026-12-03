"""Exclude only this build's newly generated output after rejecting any source drift."""
import hashlib
import json
from pathlib import Path
import plistlib
import subprocess

root = Path(__file__).resolve().parents[4]
evidence = Path(__file__).resolve().parent / 'build'
original = root / 'apps/desktop-client/release-chat-bottom-official-20261119'
destination = root / 'apps/desktop-client/.build/release-chat-bottom-official-20261119'
before = json.loads((evidence / 'source-before-build.json').read_text())
after = json.loads((evidence / 'source-after-build.json').read_text())
prefix = str(original.relative_to(root)) + '/'
changed = [name for name, value in before['files'].items() if after['files'].get(name) != value]
added = sorted(set(after['files']) - set(before['files']))
assert not changed, changed
assert added and all(name.startswith(prefix) for name in added), added
assert not destination.exists()
original.rename(destination)

recovered = evidence / 'source-after-build-recovered.json'
subprocess.run(['python3', str(root / 'docs/reports/assets/2026-11-13-browser-reading-and-app-cleanup/source-fingerprint.py'),
                '--root', str(root), '--output', str(recovered)], check=True)
current = json.loads(recovered.read_text())
current['baseInputCount'] = len(current['files'])
current['baseInputSHA256'] = current['combined']
auxiliary = json.loads((evidence.parent / 'auxiliary-inputs.json').read_text())['auxiliaryInputSHA256']
for name, expected in auxiliary.items():
    actual = hashlib.sha256((root / name).read_bytes()).hexdigest()
    assert actual == expected, name
    current['files'][name] = actual
assert current['files'] == before['files'], 'Source inputs changed'
current['combined'] = hashlib.sha256(json.dumps(current['files'], sort_keys=True, separators=(',', ':')).encode()).hexdigest()
recovered.write_text(json.dumps(current, indent=2) + '\n')

bundle = destination / 'mac-arm64/Dravion.app'
subprocess.run(['codesign', '--verify', '--deep', '--strict', str(bundle)], check=True)
info = plistlib.loads((bundle / 'Contents/Info.plist').read_bytes())
installed = plistlib.loads(Path('/Applications/Dravion.app/Contents/Info.plist').read_bytes())
assert installed['CFBundleVersion'] == '20261119215759', 'Installed build changed during packaging'
sha = lambda name: hashlib.sha256((bundle / name).read_bytes()).hexdigest()
record = {
    'version': info['CFBundleShortVersionString'], 'build': info['CFBundleVersion'], 'bundleID': info['CFBundleIdentifier'],
    'previousInstalledBuild': installed['CFBundleVersion'],
    'appArchiveSHA256': sha('Contents/Resources/app.asar'),
    'nativeHostSHA256': sha('Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost'),
    'strictSignatureVerified': True, 'sourceInputsStableDuringBuild': True,
    'sourceInputCount': len(before['files']), 'sourceInputSHA256': current['combined'],
    'baseInputCount': current['baseInputCount'], 'baseInputSHA256': current['baseInputSHA256'],
    'auxiliaryInputCount': len(auxiliary), 'usedExistingElectronDistribution': True,
    'package': {'command': 'npm run package:mac -w @dravion/desktop-client -- --config.directories.output=' + str(original)
               + ' --config.electronDist=../../node_modules/electron/dist', 'exitCode': 0},
    'verificationRecovery': {'reason': 'Generated output directory was included in rg source enumeration',
        'originalWrapperExitCode': 1, 'sourceFilesChanged': [], 'addedOutputFiles': added,
        'relocatedOutput': str(destination), 'beforeAndRecoveredSourceFilesIdentical': True},
}
(evidence / 'build.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps({key: record[key] for key in ['build', 'sourceInputCount', 'sourceInputSHA256', 'strictSignatureVerified']}))
