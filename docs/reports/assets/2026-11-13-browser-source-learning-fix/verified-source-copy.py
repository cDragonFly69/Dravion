"""Create a build copy from a verified source manifest without editing its repository."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

parser = argparse.ArgumentParser(description=__doc__)
for name in ('root', 'manifest', 'baseline', 'destination', 'record'):
    parser.add_argument('--' + name, type=Path, required=True)
args = parser.parse_args()
root, baseline = args.root.resolve(), args.baseline.resolve()
destination = args.destination.resolve()
expected = json.loads(args.manifest.read_text())
if destination.exists() or args.record.exists():
    raise SystemExit('Inspect existing build copy or record before retrying')
destination.mkdir(parents=True)
restored, auxiliary = [], {}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def target(name):
    relative = Path(name)
    if relative.is_absolute() or '..' in relative.parts:
        raise ValueError('Invalid manifest path: ' + str(name))
    result = destination / relative
    result.parent.mkdir(parents=True, exist_ok=True)
    return result


def copy_file(name, source, data=None):
    if data is None:
        data = source.read_bytes()
    output = target(name)
    output.write_bytes(data)
    output.chmod(source.stat().st_mode & 0o777)
    return sha(data)


for name, fingerprint in expected['files'].items():
    for parent in (root, baseline):
        source = parent / name
        if source.is_file():
            data = source.read_bytes()
            if sha(data) == fingerprint:
                copy_file(name, source, data)
                if parent == baseline:
                    restored.append(name)
                break
    else:
        raise RuntimeError('No verified copy of ' + name)

# These immutable build dependencies are outside the earlier source manifest.
extras = [
    'platforms/desktop/Scripts', 'platforms/desktop/Smoke', 'platforms/desktop/Crash',
    'platforms/desktop/Vendor', 'platforms/desktop/Package.resolved',
    'third_party/swiftterm', 'third_party/mermaid', 'third_party/xterm',
    'third_party/openmausbot-ui/package.json', 'third_party/openmausbot-ui/LICENSE',
    'third_party/openmausbot-ui/NOTICE', 'third_party/openmausbot-ui/public',
    'third_party/openmausbot-ui/third_party/t3-code/LICENSE',
    'platforms/desktop-windows/electron/core', 'platforms/desktop-windows/src/shared.ts',
    'third_party/pi/LICENSE', 'third_party/pi/PI-ACP-LICENSE',
    'packs/rea/upstream/LICENSE',
    'docs/reports/assets/2026-11-13-browser-reading-and-app-cleanup/source-fingerprint.py',
]
extras.extend('third_party/openmausbot-ui/electron/' + name + '.mjs' for name in (
    'cloud-send-parts', 'cloud-team-plan', 'onboarding-record',
    'organization-branding', 'server-address', 'server-probe'))
for folder in ('lancer-video', 'openbot-notch', 'openbot-workflow', 'lancer-delivery'):
    extras.extend('third_party/' + folder + '/' + name for name in ('LICENSE', 'NOTICE'))
excluded = {'.git', 'node_modules', '.build', 'build', 'dist', '__pycache__', '.DS_Store'}
for name in extras:
    source = root / name
    if not source.exists():
        raise RuntimeError('Missing build dependency ' + name)
    files = source.rglob('*') if source.is_dir() else [source]
    for item in files:
        relative = item.relative_to(root)
        if not item.is_file() or item.is_symlink() or excluded.intersection(relative.parts):
            continue
        if item.name.startswith('.env') or item.suffix in {'.db', '.sqlite', '.log', '.pem', '.key'}:
            raise RuntimeError('Unexpected private file in build dependency ' + str(relative))
        if str(relative) not in expected['files']:
            auxiliary[str(relative)] = copy_file(relative, item)

# .ignore retains the original enumeration rules even outside a Git checkout.
parents = {root}
for name in expected['files']:
    parents.update(p for p in (root / name).parents if p == root or root in p.parents)
for parent in parents:
    ignore = parent / '.gitignore'
    if ignore.is_file():
        relative = ignore.relative_to(root)
        copy_file(relative, ignore)
        copy_file(relative.with_name('.ignore'), ignore)

# Reuse installed packages and copy only SwiftPM's dependency cache, never its outputs.
(destination / 'node_modules').symlink_to(root / 'node_modules', target_is_directory=True)
cache = destination / 'platforms/desktop/.build'
cache.mkdir(parents=True, exist_ok=True)
for name in ('checkouts', 'artifacts', 'repositories'):
    source = root / 'platforms/desktop/.build' / name
    if not source.is_dir():
        raise RuntimeError('Missing resolved Swift dependency cache: ' + name)
    subprocess.run(['cp', '-cR', str(source), str(cache / name)], check=True)
state = root / 'platforms/desktop/.build/workspace-state.json'
(cache / 'workspace-state.json').write_text(state.read_text().replace(str(root), str(destination)))
sidecars = destination / 'platforms/desktop/.sidecars'
sidecars.mkdir(parents=True, exist_ok=True)
for name in ('opencode', 'licenses'):
    subprocess.run(['cp', '-cR', str(root / 'platforms/desktop/.sidecars' / name), str(sidecars / name)], check=True)

manifest = destination / 'verified-sources.json'
script = destination / 'docs/reports/assets/2026-11-13-browser-reading-and-app-cleanup/source-fingerprint.py'
subprocess.run(['python3', str(script), '--root', str(destination), '--output', str(manifest)], check=True)
actual = json.loads(manifest.read_text())
if actual['files'] != expected['files']:
    changes = [name for name in set(actual['files']) | set(expected['files'])
               if actual['files'].get(name) != expected['files'].get(name)]
    raise RuntimeError('Build copy differs from verified inputs: ' + str(sorted(changes)))
record = {
    'sourceRepository': str(root), 'buildCopy': str(destination),
    'verifiedInputCount': len(expected['files']), 'verifiedInputSHA256': expected['combined'],
    'restoredFromMatchingBackup': restored, 'auxiliaryInputSHA256': auxiliary,
    'repositoryModified': False, 'copiedBusinessData': False,
    'compiledOutputsReused': False, 'installedDependenciesReused': True,
}
args.record.write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps({key: value for key, value in record.items() if key != 'auxiliaryInputSHA256'}), flush=True)
