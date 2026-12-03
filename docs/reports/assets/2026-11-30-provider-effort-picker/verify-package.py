"""Verify the signed app, compare built resources, and retain public identity evidence."""
import hashlib
import json
import plistlib
import re
import subprocess
import sys
from pathlib import Path

root = Path.cwd()
evidence = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else Path(__file__).resolve().parent
app = Path(sys.argv[1]).resolve()
resources = app / 'Contents/Resources'
record = {'passed': False, 'app': str(app), 'notarized': False}


def run(args):
    result = subprocess.run(args, capture_output=True, text=True, check=True, timeout=60)
    return result.stdout + result.stderr


def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


try:
    info = plistlib.loads((app / 'Contents/Info.plist').read_bytes())
    record['version'] = info['CFBundleShortVersionString']
    assert info['CFBundleDisplayName'] == 'Tavro'
    assert info['CFBundleIdentifier'] == 'com.stablyai.tavro'
    assert info['CFBundleName'] == 'Dravion'
    assert record['version'].startswith('1.4.214-local.')
    run(['codesign', '--verify', '--deep', '--strict', str(app)])
    details = run(['codesign', '-d', '--verbose=4', str(app)])
    requirement = re.search(r'^designated => (.+)$', run(['codesign', '-d', '-r-', str(app)]), re.MULTILINE)[1]
    pin = json.loads((root / '.dravion/macos-signing-identity.json').read_text())
    assert requirement == pin['requirement'] and 'cdhash' not in requirement
    assert 'Signature=adhoc' not in details
    record['signing'] = {**pin, 'cdhash': re.search(r'^CDHash=(.+)$', details, re.MULTILINE)[1]}
    record['architecture'] = run(['lipo', '-archs', str(app / 'Contents/MacOS/Tavro')]).strip()
    assert record['architecture'] == 'arm64'
    count = 0
    for file in (root / 'out/renderer').rglob('*'):
        if file.is_file() and file.suffix in {'.js', '.css', '.html'}:
            copied = resources / 'app.asar.unpacked/out/renderer' / file.relative_to(root / 'out/renderer')
            assert digest(file) == digest(copied), f'Stale renderer: {file.name}'
            count += 1
    assert count > 0
    record['rendererAssetsMatchBuild'] = count
    notices = Path('resources/licenses/model-provider-icons')
    record['iconLicenses'] = {}
    for name in ('LICENSE', 'NOTICE'):
        copied = resources / 'app.asar.unpacked' / notices / name
        assert digest(copied) == digest(root / notices / name)
        record['iconLicenses'][name] = digest(copied)
    checker = evidence.parent / '2026-11-28-tool-hub-image-api/verify-package-content.mjs'
    record['packagedContent'] = json.loads(run(['node', str(checker), str(app)]))
    record['appAsarSha256'] = digest(resources / 'app.asar')
    record['passed'] = True
finally:
    (evidence / 'package-result.json').write_text(json.dumps(record, indent=2) + '\n')
    print(json.dumps(record))
