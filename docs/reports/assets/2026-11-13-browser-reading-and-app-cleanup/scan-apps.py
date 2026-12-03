"""Inventory Dravion main bundles without traversing dependencies or app internals."""
import argparse
import json
import os
from pathlib import Path
import plistlib
from xml.parsers.expat import ExpatError

parser = argparse.ArgumentParser()
parser.add_argument('--roots-from', type=Path, required=True)
parser.add_argument('--output', type=Path, required=True)
arguments = parser.parse_args()
roots = json.loads(arguments.roots_from.read_text())['roots']
identifiers = {'ai.dravion.desktop.universal', 'local.relay.native'}
skip = {'.git', 'node_modules', '.Trash', '.npm', '.cache'}
apps, errors, seen = [], [], set()


def scan_error(error):
    errors.append({'path': str(error.filename), 'error': str(error)})


for root in roots:
    if not Path(root).exists():
        continue
    for directory, directories, _ in os.walk(root, followlinks=False, onerror=scan_error):
        path = Path(directory)
        if path.name.lower().endswith('.app'):
            directories[:] = []
            real = path.resolve()
            if real in seen:
                continue
            seen.add(real)
            plist = path / 'Contents/Info.plist'
            if not plist.is_file():
                continue
            try:
                info = plistlib.loads(plist.read_bytes())
            except (OSError, plistlib.InvalidFileException, ExpatError) as error:
                errors.append({'path': str(plist), 'error': str(error)})
                continue
            if info.get('CFBundleIdentifier') in identifiers:
                apps.append({'path': str(path), 'realPath': str(real),
                             'build': str(info.get('CFBundleVersion', 'unknown')),
                             'version': str(info.get('CFBundleShortVersionString', 'unknown')),
                             'bundleID': info['CFBundleIdentifier']})
        else:
            directories[:] = [name for name in directories if name not in skip]

result = {'roots': roots, 'apps': sorted(apps, key=lambda item: item['realPath']), 'errors': errors}
arguments.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'mainAppCount': len(apps), 'apps': result['apps'], 'scanErrors': len(errors)}, ensure_ascii=False))
