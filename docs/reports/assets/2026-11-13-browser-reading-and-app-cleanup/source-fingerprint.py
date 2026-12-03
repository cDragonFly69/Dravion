"""Record current desktop build and verification inputs; never reuse older hashes."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--output', type=Path, required=True)
arguments = parser.parse_args()
root = arguments.root.resolve()
roots = [
    'apps/desktop-client', 'assets/brand', 'assets/avatars/characters',
    'platforms/desktop/Assets', 'platforms/desktop/Helpers', 'platforms/desktop/Package.swift',
    'platforms/desktop/Sources', 'platforms/desktop/Tests', 'platforms/desktop/Widget',
    'third_party/openmausbot-ui/src', 'third_party/openmausbot-ui/shared',
    'third_party/lancer-light-ui', 'third_party/21st-interactions',
    'docs/fixtures/assistant-browser-learning.webm', 'package.json', 'package-lock.json',
]
paths = subprocess.run(['rg', '--files', '--', *roots], cwd=root,
                       check=True, capture_output=True, text=True).stdout.splitlines()
files = {name: hashlib.sha256((root / name).read_bytes()).hexdigest() for name in sorted(set(paths))}
combined = hashlib.sha256(json.dumps(files, sort_keys=True, separators=(',', ':')).encode()).hexdigest()
result = {'algorithm': 'SHA-256', 'roots': roots, 'files': files, 'combined': combined}
arguments.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'output': str(arguments.output), 'files': len(files), 'combined': combined}))
