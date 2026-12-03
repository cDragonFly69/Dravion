"""Check the locally signed app without opening it or touching user profiles."""

import hashlib
import json
from pathlib import Path
import plistlib
import subprocess
import sys

root = Path.cwd()
app = Path(sys.argv[1]).resolve()
evidence = Path(__file__).resolve().parent
contents = app / 'Contents'
resources = contents / 'Resources'
record = {'appPath': str(app), 'localOnly': True, 'passed': False}


def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def run(arguments):
    result = subprocess.run(arguments, capture_output=True, text=True, timeout=60)
    if result.returncode:
        raise RuntimeError(f'{Path(arguments[0]).name} exited {result.returncode}: {result.stderr[-1000:]}')
    return result.stdout.strip()


try:
    identity = plistlib.loads((contents / 'Info.plist').read_bytes())
    record['name'] = identity.get('CFBundleDisplayName', identity['CFBundleName'])
    record['version'] = identity['CFBundleShortVersionString']
    record['bundleIdentifier'] = identity['CFBundleIdentifier']
    assert record['name'] == 'Dravion'
    assert record['version'] == '1.4.214-local.20261128.tool-hub-image-api'
    icon_name = identity['CFBundleIconFile']
    icon = resources / icon_name
    if not icon.is_file():
        icon = resources / f'{icon_name}.icns'
    record['iconSha256'] = digest(icon)
    assert record['iconSha256'] == digest(root / 'resources/build/icon.icns')
    run(['codesign', '--verify', '--deep', '--strict', str(app)])
    record['signatureVerified'] = True
    record['architecture'] = run(['lipo', '-archs', str(contents / 'MacOS/Dravion')])
    assert record['architecture'] == 'arm64'
    record['appAsarSha256'] = digest(resources / 'app.asar')
    original_renderer = root / 'out/renderer'
    packaged_renderer = resources / 'app.asar.unpacked/out/renderer'
    checked = 0
    for original in original_renderer.rglob('*'):
        if not original.is_file() or original.suffix not in {'.js', '.css', '.html'}:
            continue
        relative = original.relative_to(original_renderer)
        copied = packaged_renderer / relative
        assert copied.is_file(), f'Missing renderer asset: {relative}'
        assert digest(original) == digest(copied), f'Stale renderer asset: {relative}'
        checked += 1
    assert checked > 0
    record['rendererAssetsMatchBuild'] = checked
    record['packagedContent'] = json.loads(run(['node', str(evidence / 'verify-package-content.mjs'), str(app)]))
    record['passed'] = True
finally:
    (evidence / 'package-verification.json').write_text(json.dumps(record, indent=2) + '\n')

print(json.dumps(record, indent=2))
