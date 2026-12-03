"""Package an isolated source copy with freshly compiled, source-matched native products."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import plistlib
import subprocess
import time

parser = argparse.ArgumentParser(description=__doc__)
for name in ('root', 'copy', 'compiled-inputs', 'manifest', 'copy-record', 'evidence'):
    parser.add_argument('--' + name, type=Path, required=True)
args = parser.parse_args()
root, copy, evidence = args.root.resolve(), args.copy.resolve(), args.evidence.resolve()
compiled = json.loads(args.compiled_inputs.read_text())['sha256']
manifest = json.loads(args.manifest.read_text())
copy_record = json.loads(args.copy_record.read_text())
sources = {**manifest['files'], **copy_record['auxiliaryInputSHA256']}


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def verify_sources():
    changed = [name for name, expected in sources.items() if not (copy / name).is_file() or sha(copy / name) != expected]
    if changed:
        raise RuntimeError('Isolated source changed: ' + str(changed))


def products_hashes(directory):
    return {str(path.relative_to(directory)): 'link:' + os.readlink(path) if path.is_symlink() else sha(path)
            for path in sorted(directory.rglob('*')) if path.is_symlink() or path.is_file()}


verify_sources()
native_inputs = {name: compiled[name] for name in sources if name.startswith((
    'platforms/desktop/Sources/', 'platforms/desktop/Helpers/', 'platforms/desktop/Widget/',
    'apps/desktop-client/native/', 'third_party/swiftterm/')) or name == 'platforms/desktop/Package.swift'}
if not native_inputs or any(not (root / name).is_file() or sha(root / name) != value or sha(copy / name) != value
                           for name, value in native_inputs.items()):
    raise RuntimeError('Native source differs from the completed compilation')
products = root / 'platforms/desktop/.build/out/Products/Release'
retained = copy / 'platforms/desktop/.build/verified-release'
if retained.exists():
    raise RuntimeError('Inspect the existing native product copy before retrying')
before = products_hashes(products)
for name in ('DravionDesktopHost', 'DravionDoubaoBridge', 'DravionWorkBuddyBridge'):
    if name not in before:
        raise RuntimeError('Missing compiled product: ' + name)
subprocess.run(['cp', '-cR', str(products), str(retained)], check=True)
if before != products_hashes(products) or before != products_hashes(retained):
    raise RuntimeError('Native products changed while copying')
client = copy / 'apps/desktop-client'
(client / '.build').mkdir(exist_ok=True)
(client / '.build/native-build.json').write_text(json.dumps({
    'configuration': 'release', 'binaryDirectory': str(retained), 'bridgesDirectory': str(retained)
}, indent=2) + '\n')
subprocess.run(['cp', '-cR', str(root / 'platforms/desktop/.sidecars/pi'), str(copy / 'platforms/desktop/.sidecars/pi')], check=True)
evidence.mkdir(parents=True, exist_ok=True)
(evidence / 'native-build-copy.json').write_text(json.dumps({
    'compiledSourceFilesVerified': len(native_inputs), 'compiledInputsSHA256': hashlib.sha256(json.dumps(native_inputs, sort_keys=True).encode()).hexdigest(),
    'productsStableWhileCopying': True,
    'compiledProductsReused': True, 'productSHA256': before, 'sharedBuildRecordUsed': False,
}, indent=2) + '\n')
previous = plistlib.loads(Path('/Applications/Dravion.app/Contents/Info.plist').read_bytes())['CFBundleVersion']
commands = [
    ['npm', 'run', 'build', '--workspace', '@dravion/desktop-client'],
    ['node', 'apps/desktop-client/scripts/prepare-resources.mjs'],
    [str(root / 'node_modules/.bin/electron-builder'), '--projectDir', str(client), '--mac', 'dir', '--arm64', '--publish', 'never',
     '--config.electronDist=' + str(root / 'node_modules/electron/dist')],
]
started = time.monotonic()
with (evidence / 'package-isolated.log').open('w') as log:
    for command in commands:
        log.write(json.dumps(command) + '\n'); log.flush()
        directory = client if command is commands[-1] else copy
        subprocess.run(command, cwd=directory, stdout=log, stderr=subprocess.STDOUT, check=True)
verify_sources()
bundle = client / 'release/mac-arm64/Dravion.app'
subprocess.run(['codesign', '--verify', '--deep', '--strict', str(bundle)], check=True)
info = plistlib.loads((bundle / 'Contents/Info.plist').read_bytes())
record = {
    'version': info['CFBundleShortVersionString'], 'build': info['CFBundleVersion'], 'bundleID': info['CFBundleIdentifier'],
    'previousInstalledBuild': previous, 'candidate': str(bundle),
    'appArchiveSHA256': sha(bundle / 'Contents/Resources/app.asar'),
    'nativeHostSHA256': sha(bundle / 'Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost'),
    'strictSignatureVerified': True, 'sourceInputsStableDuringBuild': True, 'sourceInputCount': len(sources),
    'sourceInputSHA256': hashlib.sha256(json.dumps(sources, sort_keys=True).encode()).hexdigest(),
    'commands': commands, 'exitCode': 0, 'seconds': round(time.monotonic() - started, 3),
}
(evidence / 'source-inputs.json').write_text(json.dumps({'files': sources}, indent=2) + '\n')
(evidence / 'build.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps(record), flush=True)
