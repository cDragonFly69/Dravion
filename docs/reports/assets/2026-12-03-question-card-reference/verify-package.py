"""Verify the signed bundle against the renderer output and input checks."""
import hashlib
import json
import plistlib
import re
import subprocess
import sys
from pathlib import Path

root = Path.cwd()
evidence = Path(__file__).resolve().parent
app = Path(sys.argv[1]).resolve()
resources = app / 'Contents/Resources'
record = {'passed': False, 'app': str(app)}


def digest(file):
    with file.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def run(args):
    result = subprocess.run(args, capture_output=True, text=True, timeout=60)
    if result.returncode:
        print(result.stdout + result.stderr, file=sys.stderr)
        result.check_returncode()
    return result.stdout + result.stderr


try:
    info = plistlib.loads((app / 'Contents/Info.plist').read_bytes())
    desktop = json.loads((evidence / 'desktop.json').read_text())
    inputs = json.loads((evidence / 'input-check.json').read_text())
    assert info['CFBundleIdentifier'] == 'com.stablyai.tavro'
    assert desktop['passed'] and inputs['passed']
    assert desktop['remainingTestProcesses'] == 0
    assert desktop['version'] == info['CFBundleShortVersionString']
    manifest = json.loads((evidence / 'built-content.json').read_text())
    excluded = []
    for file, expected in manifest.items():
        if file.startswith('out/renderer/.vite/'):
            excluded.append(file)
            continue
        actual = resources / 'app.asar.unpacked' / file if file.startswith('out/') else root / file
        assert digest(actual) == expected, f'Build content differs: {file}'
    run(['/usr/bin/codesign', '--verify', '--deep', '--strict', str(app)])
    details = run(['/usr/bin/codesign', '-d', '--verbose=4', str(app)])
    requirement_output = run(['/usr/bin/codesign', '-d', '-r-', str(app)])
    requirement = re.search(r'^designated => (.+)$', requirement_output, re.MULTILINE)[1]
    pin = json.loads((root / '.dravion/macos-signing-identity.json').read_text())
    assert requirement == pin['requirement']
    assert f"TeamIdentifier={pin['teamId']}" in details
    assert f"Authority={pin['name']}" in details
    record.update(
        passed=True,
        version=info['CFBundleShortVersionString'],
        appAsarSha256=digest(resources / 'app.asar'),
        verifiedBuildFiles=len(manifest) - len(excluded),
        excludedBuildMetadata={'files': excluded, 'rule': 'config/electron-builder.config.cjs excludes out/renderer/.vite'},
        signing={**pin, 'cdhash': re.search(r'^CDHash=(.+)$', details, re.MULTILINE)[1]},
        signatureDetails=details,
        signatureRequirement=requirement,
    )
finally:
    (evidence / 'package-result.json').write_text(json.dumps(record, indent=2) + '\n')
    print(json.dumps(record))
