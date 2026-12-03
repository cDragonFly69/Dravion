"""Inspect package code and running bundle paths without reading account data."""
import argparse
import datetime
import hashlib
import json
from pathlib import Path
import plistlib
import subprocess

evidence = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output', default='running-builds.json')
parser.add_argument('apps', nargs='+')
args = parser.parse_args()
processes = subprocess.run(['ps', '-axo', 'pid=,comm='], check=True, capture_output=True, text=True, timeout=10)
running = {}
for line in processes.stdout.splitlines():
    fields = line.strip().split(None, 1)
    if len(fields) == 2 and fields[1].endswith('/Dravion.app/Contents/MacOS/Dravion'):
        running.setdefault(fields[1], []).append(int(fields[0]))
record = {'inspectedUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'packages': []}
for app in [Path(arg).resolve() for arg in args.apps]:
    info = plistlib.loads((app / 'Contents/Info.plist').read_bytes())
    main = app / 'Contents/Resources/app.asar.unpacked/out/main'
    code = '\n'.join(file.read_text(errors='replace') for file in main.rglob('*.js'))
    record['packages'].append({
        'path': str(app),
        'version': info['CFBundleShortVersionString'],
        'activePids': running.get(str(app / 'Contents/MacOS/Dravion'), []),
        'httpsProviderPresent': 'dravion_openai_https' in code,
        'websocketDisablePresent': 'supports_websockets=false' in code,
        'modelMetadataRepairPresent': 'Selected model has no local metadata' in code,
        'asarSha256': hashlib.sha256((app / 'Contents/Resources/app.asar').read_bytes()).hexdigest(),
    })
(evidence / args.output).write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n')
print(json.dumps(record, ensure_ascii=False))
