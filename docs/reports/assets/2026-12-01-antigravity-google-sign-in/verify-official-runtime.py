"""Verify Google's public agy release and obtain an auth URL in a disposable file-store HOME."""
from pathlib import Path
import hashlib
import json
import os
import re
import selectors
import shutil
import signal
import subprocess
import tarfile
import tempfile
import time
from urllib.parse import parse_qs, urlsplit

evidence = Path(__file__).resolve().parent
temporary = Path(tempfile.mkdtemp(prefix='tavro-official-agy-', dir='/private/tmp'))
manifest_url = 'https://antigravity-cli-auto-updater-974169037036.us-central1.run.app/manifests/darwin_arm64.json'
record = {'manifestUrl': manifest_url, 'route': 'direct diagnostic; application proxy settings unchanged'}
child = None


def fetch(url, output, limit):
    subprocess.run(['curl', '--fail', '--silent', '--show-error', '--location', '--proto', '=https', '--noproxy', '*', '--connect-timeout', '15', '--max-time', str(limit), '--output', str(output), url], check=True, timeout=limit + 5)


try:
    fetch(manifest_url, temporary / 'manifest.json', 30)
    manifest = json.loads((temporary / 'manifest.json').read_text())
    url = urlsplit(manifest['url'])
    assert url.scheme == 'https' and url.netloc == 'storage.googleapis.com'
    assert url.path.startswith('/antigravity-public/antigravity-cli/')
    assert re.fullmatch(r'\d+\.\d+\.\d+', manifest['version'])
    assert re.fullmatch(r'[a-fA-F0-9]{128}', manifest['sha512'])
    archive = temporary / 'cli.tar.gz'
    fetch(manifest['url'], archive, 120)
    digest = hashlib.sha512(archive.read_bytes()).hexdigest()
    assert digest == manifest['sha512'].lower()
    with tarfile.open(archive) as bundle:
        entries = [entry for entry in bundle.getmembers() if entry.isfile() and Path(entry.name).name == 'antigravity']
        assert len(entries) == 1
        executable = temporary / 'agy'
        executable.write_bytes(bundle.extractfile(entries[0]).read())
    executable.chmod(0o700)
    isolated = temporary / 'home'
    isolated.mkdir(mode=0o700)
    env = {'PATH': '/usr/bin:/bin:/usr/sbin:/sbin', 'HOME': str(isolated), 'USERPROFILE': str(isolated), 'TMPDIR': str(temporary), 'SSH_CONNECTION': '127.0.0.1 1 127.0.0.1 2', 'AGY_CLI_DISABLE_AUTO_UPDATE': 'true', 'BROWSER': '/usr/bin/true'}
    version = subprocess.run([str(executable), '--version'], env=env, cwd=temporary, text=True, capture_output=True, timeout=15, check=True).stdout.strip()
    assert manifest['version'] in version
    record.update({'version': version, 'archiveUrl': manifest['url'], 'archiveBytes': archive.stat().st_size, 'sha512': digest, 'checksumMatched': True})
    child = subprocess.Popen([str(executable), 'acp', '--login'], env=env, cwd=temporary, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, start_new_session=True)
    selector = selectors.DefaultSelector()
    selector.register(child.stdout, selectors.EVENT_READ)
    text = ''
    deadline = time.monotonic() + 30
    while time.monotonic() < deadline and child.poll() is None:
        for key, _ in selector.select(1):
            block = os.read(key.fileobj.fileno(), 16384)
            if not block:
                break
            text = (text + block.decode(errors='replace'))[-65536:]
        links = re.findall(r'https://accounts\.google\.com/[^\s]+', text)
        if links:
            parsed = urlsplit(links[0])
            params = parse_qs(parsed.query)
            assert params.get('redirect_uri') == ['https://antigravity.google/oauth-callback']
            assert params.get('response_type') == ['code'] and len(params.get('state', [])) == 1
            record.update({'loginUrlOrigin': f'{parsed.scheme}://{parsed.netloc}', 'loginUrlPath': parsed.path, 'officialCallbackVerified': True, 'authorizationCodeSubmitted': False})
            break
    selector.close()
    assert record.get('officialCallbackVerified'), 'Official CLI did not emit its Google authorization URL within 30 seconds'
    record['passed'] = True
except Exception as error:
    record['failure'] = str(error)
    raise
finally:
    if child is not None and child.poll() is None:
        os.killpg(child.pid, signal.SIGTERM)
        try:
            child.wait(timeout=5)
        except subprocess.TimeoutExpired:
            os.killpg(child.pid, signal.SIGKILL)
            child.wait(timeout=5)
    shutil.rmtree(temporary)
    record['temporaryFilesRemoved'] = True
    record['processExited'] = child is None or child.poll() is not None
    (evidence / 'official-runtime-verification.json').write_text(json.dumps(record, indent=2) + '\n')
    print(json.dumps(record, indent=2))
