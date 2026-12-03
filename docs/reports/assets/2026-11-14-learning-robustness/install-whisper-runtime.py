"""Relocate verified Homebrew bottles into Dravion's local media tools directory.

Uses the same otool/install_name_tool/ad-hoc-sign approach as scripts/macos-bundle.py.
Does not upgrade Homebrew packages or edit shell configuration.
"""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import shlex
import subprocess
import tarfile
import tempfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--bottle', type=Path, action='append', required=True)
parser.add_argument('--data-root', type=Path, required=True)
parser.add_argument('--evidence', type=Path, required=True)
args = parser.parse_args()
target = args.data_root / 'media/tools/whisper-1.9.5_2'
if target.exists():
    raise SystemExit('Inspect existing runtime before replacing it: ' + str(target))

def run(*command):
    return subprocess.run(command, check=True, text=True, capture_output=True).stdout

with tempfile.TemporaryDirectory(prefix='dravion-whisper-runtime-') as staging:
    unpacked = Path(staging)
    for archive in args.bottle:
        with tarfile.open(archive) as tar:
            tar.extractall(unpacked, filter='data')
    backends = sorted(unpacked.glob('ggml/*/libexec/libggml-*.so'))
    if not any(file.name.startswith('libggml-cpu-') for file in backends):
        raise RuntimeError('The ggml bottle has no CPU backend')
    files = ['whisper-cli', 'libwhisper.1.dylib', 'libggml.1.dylib', 'libggml-base.1.dylib', 'libomp.dylib']
    files += [file.name for file in backends]
    for name in files:
        matches = list(unpacked.rglob(name))
        if len(matches) != 1:
            raise RuntimeError('Expected exactly one ' + name)
        # ggml discovers backends beside its executable. Keep them there so this
        # runtime never depends on the bottle's original Homebrew Cellar path.
        destination = target / ('bin' if name == 'whisper-cli' or name.endswith('.so') else 'lib') / name
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(matches[0].resolve(), destination)
    for file in list((target / 'lib').iterdir()) + list((target / 'bin').iterdir()):
        library = file.suffix in ('.dylib', '.so')
        prefix = '@loader_path/' if file.parent.name == 'lib' else '@loader_path/../lib/'
        for line in run('otool', '-L', str(file)).splitlines()[1:]:
            dependency = line.strip().split(' (')[0]
            if dependency.startswith(('/usr/lib/', '/System/Library/')):
                continue
            name = Path(dependency).name
            if name not in files:
                raise RuntimeError('Unexpected dependency: ' + dependency)
            run('install_name_tool', '-change', dependency, prefix + name, str(file))
        if library:
            run('install_name_tool', '-id', '@rpath/' + file.name, str(file))
        run('codesign', '--force', '--sign', '-', str(file))
    for license_file in unpacked.rglob('LICENSE*'):
        if license_file.is_file():
            output = target / 'licenses' / str(license_file.relative_to(unpacked)).replace('/', '-')
            output.parent.mkdir(exist_ok=True)
            shutil.copy2(license_file, output)
    command = target / 'bin/whisper-cli'
    probe = subprocess.run([str(command), '--help'], text=True, capture_output=True, timeout=10)
    probe_output = probe.stderr + probe.stdout
    if probe.returncode != 0 or 'usage:' not in probe_output:
        raise RuntimeError('Relocated whisper-cli failed its help probe: ' + probe.stderr[:1000])
    entry = args.data_root / 'media/tools/bin/whisper-cli'
    entry.parent.mkdir(parents=True, exist_ok=True)
    if entry.exists() or entry.is_symlink():
        raise RuntimeError('Existing tool entry was preserved: ' + str(entry))
    # _NSGetExecutablePath does not resolve a symlink. Execute the real path so
    # ggml can discover the co-located CPU/Metal backends for every caller.
    entry.write_text('#!/bin/sh\nexec ' + shlex.quote(str(command)) + ' "$@"\n')
    entry.chmod(0o755)
summary = {'runtime': 'whisper.cpp 1.9.5_2', 'installed': True, 'isolatedFromHomebrew': True,
           'bottles': {file.name: hashlib.sha256(file.read_bytes()).hexdigest() for file in args.bottle},
           'files': {str(file.relative_to(target)): hashlib.sha256(file.read_bytes()).hexdigest()
                     for file in target.rglob('*') if file.is_file()}, 'helpProbe': 'passed',
           'backendsInstalled': [file.name for file in backends], 'inferenceVerified': False,
           'entrySHA256': hashlib.sha256(entry.read_bytes()).hexdigest()}
args.evidence.write_text(json.dumps(summary, indent=2) + '\n')
print('Installed isolated whisper-cli; help probe passed.')
