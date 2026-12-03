"""Verify the selected release's identity, signature and packaged renderer."""
import hashlib
import json
from pathlib import Path
import plistlib
import subprocess
import sys

root = Path.cwd()
evidence = Path(__file__).resolve().parent
app = Path(sys.argv[1]).resolve()
expected_version = sys.argv[2]
resources = app / 'Contents/Resources'
record = {'appPath': str(app), 'passed': False}


def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def run(command):
    return subprocess.run(command, check=True, capture_output=True, text=True, timeout=60).stdout.strip()


try:
    info = plistlib.loads((app / 'Contents/Info.plist').read_bytes())
    record['name'] = info.get('CFBundleDisplayName', info['CFBundleName'])
    record['version'] = info['CFBundleShortVersionString']
    record['bundleId'] = info['CFBundleIdentifier']
    assert record['name'] == 'Dravion'
    assert record['version'] == expected_version
    assert record['bundleId'] == 'com.stablyai.orca'
    icon = resources / info['CFBundleIconFile']
    if not icon.is_file():
        icon = icon.with_suffix('.icns')
    assert digest(icon) == digest(root / 'resources/build/icon.icns')
    run(['codesign', '--verify', '--deep', '--strict', str(app)])
    record['signatureVerified'] = True
    record['architecture'] = run(['lipo', '-archs', str(app / 'Contents/MacOS/Dravion')])
    assert record['architecture'] == 'arm64'
    count = 0
    for file in (root / 'out/renderer').rglob('*'):
        if file.is_file() and file.suffix in {'.js', '.css', '.html'}:
            copied = resources / 'app.asar.unpacked/out/renderer' / file.relative_to(root / 'out/renderer')
            assert digest(file) == digest(copied), f'Stale renderer: {file.name}'
            count += 1
    assert count > 0
    record['rendererAssetsMatchBuild'] = count
    checker = evidence.parent / '2026-11-28-tool-hub-image-api/verify-package-content.mjs'
    record['packagedContent'] = json.loads(run(['node', str(checker), str(app)]))
    record['appAsarSha256'] = digest(resources / 'app.asar')
    record['passed'] = True
finally:
    (evidence / 'package-result.json').write_text(json.dumps(record, indent=2) + '\n')

print(json.dumps(record))
