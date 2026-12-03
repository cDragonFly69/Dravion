"""Package Dravion and reject changes to source inputs during the build."""
import argparse
import hashlib
import json
from pathlib import Path
import plistlib
import subprocess
import time

parser = argparse.ArgumentParser(description=__doc__)
for name in ('root', 'output', 'evidence'):
    parser.add_argument('--' + name, type=Path, required=True)
parser.add_argument('--auxiliary-inputs-record', type=Path)
args = parser.parse_args()
root, output, evidence = args.root.resolve(), args.output.resolve(), args.evidence.resolve()
if output.exists():
    raise SystemExit('Inspect existing release directory before retrying')
evidence.mkdir(parents=True, exist_ok=True)
fingerprinter = root / 'docs/reports/assets/2026-11-13-browser-reading-and-app-cleanup/source-fingerprint.py'
auxiliary = (json.loads(args.auxiliary_inputs_record.read_text())['auxiliaryInputSHA256']
             if args.auxiliary_inputs_record else {})

def fingerprint(name):
    path = evidence / name
    subprocess.run(['python3', str(fingerprinter), '--root', str(root), '--output', str(path)], check=True)
    value = json.loads(path.read_text())
    value['baseInputCount'] = len(value['files'])
    value['baseInputSHA256'] = value['combined']
    for filename, expected in auxiliary.items():
        relative = Path(filename)
        if relative.is_absolute() or '..' in relative.parts:
            raise RuntimeError('Invalid auxiliary input path')
        actual = hashlib.sha256((root / relative).read_bytes()).hexdigest()
        if actual != expected:
            raise RuntimeError('Auxiliary build input changed: ' + filename)
        value['files'][filename] = actual
    value['combined'] = hashlib.sha256(json.dumps(value['files'], sort_keys=True, separators=(',', ':')).encode()).hexdigest()
    path.write_text(json.dumps(value, indent=2) + '\n')
    return value

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

before = fingerprint('source-before-build.json')
previous = plistlib.loads(Path('/Applications/Dravion.app/Contents/Info.plist').read_bytes())['CFBundleVersion']
command = ['npm', 'run', 'package:mac', '-w', '@dravion/desktop-client', '--',
           '--config.directories.output=' + str(output), '--config.electronDist=../../node_modules/electron/dist']
started = time.monotonic()
with (evidence / 'package.log').open('w') as log:
    result = subprocess.run(command, cwd=root, stdout=log, stderr=subprocess.STDOUT)
if result.returncode:
    raise SystemExit('Packaging failed: ' + str(evidence / 'package.log'))
after = fingerprint('source-after-build.json')
if before['files'] != after['files']:
    changed = [name for name in set(before['files']) | set(after['files'])
               if before['files'].get(name) != after['files'].get(name)]
    raise SystemExit('Build inputs changed: ' + str(sorted(changed)))
bundle = output / 'mac-arm64/Dravion.app'
info = plistlib.loads((bundle / 'Contents/Info.plist').read_bytes())
subprocess.run(['codesign', '--verify', '--deep', '--strict', str(bundle)], check=True)
record = {
    'version': info['CFBundleShortVersionString'], 'build': info['CFBundleVersion'],
    'bundleID': info['CFBundleIdentifier'], 'previousInstalledBuild': previous,
    'appArchiveSHA256': sha(bundle / 'Contents/Resources/app.asar'),
    'nativeHostSHA256': sha(bundle / 'Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost'),
    'strictSignatureVerified': True, 'sourceInputsStableDuringBuild': True,
    'sourceInputCount': len(before['files']), 'sourceInputSHA256': before['combined'],
    'baseInputCount': before['baseInputCount'], 'baseInputSHA256': before['baseInputSHA256'],
    'auxiliaryInputCount': len(auxiliary),
    'usedExistingElectronDistribution': True, 'videoDownloaderInstalled': False,
    'package': {'command': command, 'exitCode': 0, 'seconds': round(time.monotonic() - started, 3)},
}
(evidence / 'build.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps(record), flush=True)
