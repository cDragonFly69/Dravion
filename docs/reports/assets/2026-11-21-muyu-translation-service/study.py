"""Inspect the installed Muyu translation path without running it or reading user data."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import time

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--app', type=Path, required=True)
parser.add_argument('--work', type=Path, required=True)
parser.add_argument('--evidence', type=Path, required=True)
parser.add_argument('--repo', type=Path, required=True)
args = parser.parse_args()
work = args.work.resolve()
work.mkdir(parents=True, exist_ok=False)
args.evidence.mkdir(parents=True, exist_ok=True)
asar = args.app / 'Contents/Resources/app.asar'
selected = {
    'main': 'out/main/index.js',
    'preload': 'out/preload/index.js',
    'reply': 'out/renderer/assets/store-patch-Dn3FQHHL.js',
    'composer': 'out/renderer/assets/NativeChatComposer-BIhiDp5s.js',
    'types': 'out/shared/muyu/translation/translation-types.js',
    'masker': 'out/shared/muyu/translation/masker.js',
    'detect': 'out/shared/muyu/translation/detect.js',
}
record = {'application': str(args.app), 'asarSHA256': hashlib.sha256(asar.read_bytes()).hexdigest(),
          'accountOrChatDataRead': False, 'targetExecuted': False, 'realModelCalls': 0,
          'privateSourceCopiedIntoProduct': False, 'sources': [], 'runs': []}

def save():
    (args.evidence / 'analysis-runs.json').write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n')

def run(label, command):
    output = work / (label + '.json')
    started = time.monotonic()
    with output.open('wb') as stream:
        result = subprocess.run(command, cwd=args.repo, stdout=stream, stderr=subprocess.PIPE, timeout=60)
    entry = {'tool': label, 'command': command, 'exitCode': result.returncode,
             'seconds': round(time.monotonic() - started, 3), 'rawOutputBytes': output.stat().st_size,
             'rawOutputSHA256': hashlib.sha256(output.read_bytes()).hexdigest(),
             'stderr': result.stderr.decode(errors='replace')[:2000]}
    record['runs'].append(entry)
    save()
    print(json.dumps(entry), flush=True)
    result.check_returncode()

run('rea', ['/opt/homebrew/bin/rea', 'inspect-artifact', str(asar), '--format', 'json'])
extract = """import { extractFile } from '@electron/asar';
import { writeFileSync } from 'node:fs';
writeFileSync(process.argv[3], extractFile(process.argv[1], process.argv[2]));"""
for label, relative in selected.items():
    target = work / (label + '.js')
    subprocess.run(['node', '--input-type=module', '-e', extract, str(asar), relative, str(target)], cwd=args.repo, check=True)
    record['sources'].append({'label': label, 'path': relative, 'bytes': target.stat().st_size,
                              'sha256': hashlib.sha256(target.read_bytes()).hexdigest()})
    run('craft-' + label, ['/Users/dragonfly/.local/bin/craft-anything-cli', '--project', str(work / (label + '.cany')),
                          '--deep', 'js-app-map', '--input-path', str(target), '--max-files', '1',
                          '--max-file-bytes', '8000000', '--max-total-bytes', '8000000',
                          '--max-nodes', '60000', '--limit', '1'])
record['sourceUnchangedAfterInspection'] = hashlib.sha256(asar.read_bytes()).hexdigest() == record['asarSHA256']
save()
