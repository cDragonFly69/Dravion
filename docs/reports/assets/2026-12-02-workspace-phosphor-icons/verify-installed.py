"""Record installed and tested versions, and verify their packaged icons and signatures."""

import hashlib
import json
import os
from pathlib import Path
import plistlib
import re
import stat
import subprocess
import sys


def digest(file):
    with file.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def inventory(app):
    records = {}
    for directory, directories, files in os.walk(app, followlinks=False):
        for name in directories + files:
            item = Path(directory) / name
            mode = stat.S_IMODE(item.lstat().st_mode)
            key = item.relative_to(app).as_posix()
            if item.is_symlink():
                records[key] = ['symlink', mode, os.readlink(item)]
            elif item.is_file():
                records[key] = ['file', mode, digest(item)]
    return records


root = Path.cwd()
evidence = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else Path(__file__).resolve().parent
snapshot = Path(sys.argv[1]).resolve()
installed = Path('/Applications/Tavro.app')
result = {'passed': False, 'installed': str(installed), 'snapshot': str(snapshot)}
try:
    expected = inventory(snapshot)
    actual = inventory(installed)
    differences = [key for key in expected.keys() | actual.keys()
                   if expected.get(key) != actual.get(key)]
    assert not differences, 'Installed bundle differs from tested snapshot; verify the current version.'
    info = plistlib.loads((installed / 'Contents/Info.plist').read_bytes())
    snapshot_info = plistlib.loads((snapshot / 'Contents/Info.plist').read_bytes())
    desktop = json.loads((evidence / 'desktop.json').read_text())
    assert desktop['passed'] and desktop['version'] == snapshot_info['CFBundleShortVersionString']
    assert desktop['remainingTestProcesses'] == 0
    assert info['CFBundleIdentifier'] == 'com.stablyai.tavro'
    resources = installed / 'Contents/Resources'
    license_file = resources / 'app.asar.unpacked/resources/licenses/phosphor-icons/LICENSE'
    assert digest(license_file) == digest(root / 'resources/licenses/phosphor-icons/LICENSE')
    chunks = list((resources / 'app.asar.unpacked/out/renderer/assets').glob('*.js'))
    icons = []
    for name in ['kanban-duotone', 'crosshair-simple-duotone']:
        original = (evidence / 'source' / (name + '.svg')).read_text()
        paths = re.findall(r'<path\s+d="([^"]+)"', original)
        assert paths
        matches = []
        for chunk in chunks:
            text = chunk.read_text()
            if all(path in text for path in paths):
                matches.append({'path': chunk.relative_to(installed).as_posix(),
                                'sha256': digest(chunk)})
        assert matches, f'Missing icon: {name}'
        icons.append({'name': name, 'chunks': matches})
    signatures = []
    for bundle in [installed, snapshot]:
        signature = {'app': str(bundle)}
        for name, args in [('verify', ['--verify', '--deep', '--strict']),
                           ('identity', ['-dv', '--verbose=4']),
                           ('requirement', ['-dr', '-'])]:
            process = subprocess.run(['/usr/bin/codesign', *args, str(bundle)],
                                     capture_output=True, text=True, timeout=60)
            signature[name] = {'exitCode': process.returncode,
                               'output': process.stdout + process.stderr}
        signature['version'] = plistlib.loads((bundle / 'Contents/Info.plist').read_bytes())['CFBundleShortVersionString']
        signature['asarSha256'] = digest(bundle / 'Contents/Resources/app.asar')
        assert signature['verify']['exitCode'] == 0
        assert 'TeamIdentifier=GLW4LC32UW' in signature['identity']['output']
        assert 'Apple Development: 8615085084938 (AMS33SRKPH)' in signature['identity']['output']
        signatures.append(signature)
    (evidence / 'signatures.json').write_text(json.dumps(signatures, indent=2) + '\n')
    assert inventory(installed) == actual, 'Installed bundle changed during verification; retry on a stable bundle.'
    result.update(
        passed=True,
        version=info['CFBundleShortVersionString'],
        desktopTestedVersion=snapshot_info['CFBundleShortVersionString'],
        bundleId=info['CFBundleIdentifier'],
        installedEntries=len(actual),
        identicalBundles=not differences,
        differentEntries=len(differences),
        manifestSha256=hashlib.sha256(json.dumps(actual, sort_keys=True).encode()).hexdigest(),
        asarSha256=digest(resources / 'app.asar'),
        licenseSha256=digest(license_file),
        compiledIcons=icons,
        installationAction='Icons are already included in the installed bundle. Installation was updated by concurrent work.',
    )
finally:
    (evidence / 'installation.json').write_text(json.dumps(result, indent=2) + '\n')
    print(json.dumps(result))
