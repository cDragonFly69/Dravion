"""Install the locally used multilingual Whisper base model with a verified content hash."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile

SOURCE = 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin'
SHA256 = '60ed5bc3dd14eea856493d334349b405782ddcaf0028d4b5df4088345fba2efe'
SIZE = 147951465
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--data-root', type=Path, required=True)
parser.add_argument('--evidence', type=Path, required=True)
parser.add_argument('--proxy')
args = parser.parse_args()
folder = args.data_root / 'media/models'
folder.mkdir(parents=True, exist_ok=True)
target = folder / 'ggml-base.bin'

def digest(path):
    with path.open('rb') as source:
        return hashlib.file_digest(source, 'sha256').hexdigest()

if target.exists():
    if target.is_symlink() or target.stat().st_size != SIZE or digest(target) != SHA256:
        raise SystemExit('Existing model differs; it was preserved, not overwritten.')
else:
    handle, temporary = tempfile.mkstemp(prefix='.whisper-download-', dir=folder)
    os.close(handle)
    temporary = Path(temporary)
    try:
        command = ['curl', '--fail', '--location', '--silent', '--show-error', '--max-time', '300',
                   '--retry', '2', '--output', str(temporary)]
        if args.proxy:
            command += ['--proxy', args.proxy]
        subprocess.run(command + [SOURCE], check=True, timeout=360)
        if temporary.stat().st_size != SIZE or digest(temporary) != SHA256:
            raise SystemExit('Model size or SHA-256 mismatch; unverified download was discarded.')
        temporary.chmod(0o600)
        os.replace(temporary, target)
    finally:
        temporary.unlink(missing_ok=True)
summary = dict(source=SOURCE, bytes=SIZE, sha256=SHA256, installed=True, model='Whisper base multilingual',
               inference='local whisper-cli; no cloud credentials', verified=True)
args.evidence.write_text(json.dumps(summary, indent=2) + '\n')
print(json.dumps(summary))
