"""Reuse the isolated desktop smoke runner with bounded execution and optional signed-bundle identity checks."""
from pathlib import Path
import argparse
import hashlib
import json
import os
import plistlib
import signal
import subprocess
import time

parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--app', type=Path)
parser.add_argument('--package', type=Path)
parser.add_argument('--evidence', type=Path, required=True)
parser.add_argument('--suite', choices=['system-network', 'reply-translation', 'request-usage'], required=True)
args = parser.parse_args()
root, evidence = args.root.resolve(), args.evidence.resolve()
evidence.mkdir(parents=True, exist_ok=False)
if bool(args.app) != bool(args.package):
    parser.error('--app and --package must be used together')

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def identity():
    if not args.app:
        return None
    app = args.app.resolve()
    return {
        'build': plistlib.loads((app / 'Contents/Info.plist').read_bytes())['CFBundleVersion'],
        'appArchiveSHA256': sha(app / 'Contents/Resources/app.asar'),
        'nativeHostSHA256': sha(app / 'Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost'),
    }

before = identity()
if before:
    expected = json.loads(args.package.read_text())
    assert all(before[key] == expected[key] for key in before)
environment = dict(os.environ, DRAVION_SMOKE_OUTPUT=str(evidence))
environment.pop('DRAVION_NATIVE_HOST', None)
if args.app:
    environment['DRAVION_SMOKE_BINARY'] = str(args.app.resolve() / 'Contents/MacOS/Dravion')
command = ['node', 'apps/desktop-client/scripts/smoke-electron.mjs', '--' + args.suite]
started = time.monotonic()
with (evidence / 'test.log').open('w') as log:
    process = subprocess.Popen(command, cwd=root, env=environment, stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
    try:
        code = process.wait(timeout=60)
    except subprocess.TimeoutExpired:
        os.killpg(process.pid, signal.SIGKILL)
        process.wait()
        code = 124
after = identity()
result_path = evidence / 'result.json'
passed = code == 0 and before == after and result_path.exists() and json.loads(result_path.read_text())['result'] == 'passed'
record = {'status': 'passed' if passed else 'failed', 'command': command, 'exitCode': code,
          'hardTimeoutSeconds': 60, 'seconds': round(time.monotonic() - started, 3),
          'before': before, 'after': after, 'bundleUnchangedDuringTest': before == after if before else None}
if args.package:
    record['packageRecord'] = str(args.package.resolve().relative_to(root))
    record['packageRecordSHA256'] = sha(args.package)
(evidence / 'bundle-verification.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps(record, indent=2))
if not passed:
    print((evidence / 'test.log').read_text()[-6000:])
raise SystemExit(0 if passed else 1)
