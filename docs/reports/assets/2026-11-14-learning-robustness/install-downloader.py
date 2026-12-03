"""Install a pinned, hash-verified yt-dlp wheel in Dravion's private environment."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import venv

VERSION = '2026.10.26'
WHEEL = 'yt_dlp-2026.10.26-py3-none-any.whl'
SOURCE = 'https://files.pythonhosted.org/packages/7f/3d/16ea7d5638cf585991f2c5705e8083688dde633d32d0871f2404e0f4d827/' + WHEEL
SHA256 = 'a05c5b5d8562f7e8a62f5334348b406af4930d56d3a65f8021d14af0e22339ae'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--data-root', type=Path, required=True)
parser.add_argument('--evidence', type=Path, required=True)
parser.add_argument('--proxy')
args = parser.parse_args()
target = args.data_root / 'media/tools' / ('yt-dlp-' + VERSION)
command = target / 'bin/yt-dlp'
if not command.exists():
    if not target.exists():
        venv.EnvBuilder(with_pip=True).create(target)
    python = target / 'bin/python3'
    if not python.exists() or not (target / 'pyvenv.cfg').is_file():
        raise SystemExit('Existing destination is not the expected virtual environment; preserved.')
    with tempfile.TemporaryDirectory(prefix='dravion-downloader-') as staging:
        wheel = Path(staging) / WHEEL
        download = ['curl', '--fail', '--location', '--silent', '--show-error', '--max-time', '60', '--output', str(wheel)]
        if args.proxy:
            download += ['--proxy', args.proxy]
        subprocess.run(download + [SOURCE], check=True, timeout=65)
        if hashlib.sha256(wheel.read_bytes()).hexdigest() != SHA256:
            raise SystemExit('The downloaded wheel hash differs from PyPI release metadata; installation stopped.')
        subprocess.run([str(python), '-m', 'pip', '--isolated', '--disable-pip-version-check', 'install',
                        '--no-index', '--no-deps', str(wheel)], check=True, timeout=60)
version = subprocess.run([str(command), '--version'], check=True, capture_output=True, text=True, timeout=10).stdout.strip()
if version != VERSION:
    raise SystemExit('Existing downloader version differs; preserved without switching the entry point.')
entry = args.data_root / 'media/tools/bin/yt-dlp'
entry.parent.mkdir(parents=True, exist_ok=True)
if entry.exists() or entry.is_symlink():
    if not entry.is_symlink() or entry.resolve() != command.resolve():
        raise SystemExit('Existing downloader entry differs; preserved.')
else:
    entry.symlink_to(command)
args.evidence.write_text(json.dumps(dict(version=version, source=SOURCE, sha256=SHA256,
    metadata='https://pypi.org/pypi/yt-dlp/' + VERSION + '/json', isolated=True,
    tlsVerification=True, versionProbe='passed'), indent=2) + '\n')
print('Installed isolated yt-dlp ' + version + '; TLS and wheel hash verified.')
