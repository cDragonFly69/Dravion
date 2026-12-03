"""Read-only validation of this task's locally signed macOS application."""
import hashlib
import json
from pathlib import Path
import plistlib
import subprocess
import sys

root = Path.cwd()
app = Path(sys.argv[1]).resolve()
contents = app / 'Contents'
resources = contents / 'Resources'
evidence = Path(__file__).resolve().parent
record = {'appPath': str(app), 'localOnly': True, 'passed': False}


def run(arguments):
    result = subprocess.run(arguments, capture_output=True, text=True, timeout=60)
    if result.returncode != 0:
        raise RuntimeError(f'{Path(arguments[0]).name} exited {result.returncode}: {result.stderr[-1000:]}')
    return result.stdout.strip()


try:
    identity = plistlib.loads((contents / 'Info.plist').read_bytes())
    record['name'] = identity.get('CFBundleDisplayName', identity['CFBundleName'])
    record['version'] = identity['CFBundleShortVersionString']
    record['bundleIdentifier'] = identity['CFBundleIdentifier']
    assert record['name'] == 'Dravion'
    assert record['version'] == '1.4.214-local.20261128.workbuddy-doubao'
    icon_name = identity['CFBundleIconFile']
    record['iconPresent'] = (resources / icon_name).is_file() or (resources / f'{icon_name}.icns').is_file()
    assert record['iconPresent']
    run(['codesign', '--verify', '--deep', '--strict', str(app)])
    record['signatureVerified'] = True
    helper = contents / 'MacOS/dravion-doubao-bridge'
    parser = run([str(helper), '--parser-self-test'])
    assert 'inline-code receipt identity' in parser
    record['nativeParserPassed'] = True
    record['helperArchitectures'] = run(['lipo', '-archs', str(helper)])
    node = root / '.dravion/orca-toolchain/node_modules/.bin/node'
    entry = resources / 'app.asar.unpacked/out/main/doubao-acp-entry.js'
    record['doubaoEntryVersion'] = run([str(node), str(entry), '--version'])
    assert record['doubaoEntryVersion'] == '1.0.0'
    source_files = {
        'native/doubao-macos/LICENSE-Lancer': 'licenses/doubao-bridge/LICENSE-Lancer',
        **{
            f'src/main/workbuddy/{name}': f'licenses/workbuddy-adapter/{name}'
            for name in ['LICENSE.codex-host', 'LICENSE.GPL-3.0', 'workbuddy-launch.ts',
                         'workbuddy-credential-bootstrap.ts', 'workbuddy-acp-launch-spec.ts',
                         'workbuddy-dialect.ts']
        }
    }
    record['sourceAndLicenseHashes'] = {}
    for source, packaged in source_files.items():
        original, copied = (root / source).read_bytes(), (resources / packaged).read_bytes()
        assert original == copied, f'Packaged source differs: {packaged}'
        record['sourceAndLicenseHashes'][packaged] = hashlib.sha256(copied).hexdigest()
    record['passed'] = True
finally:
    (evidence / 'package-verification.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps(record, indent=2))
