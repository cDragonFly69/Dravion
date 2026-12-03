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
parser.add_argument('--app', type=Path, required=True)
parser.add_argument('--package', type=Path, required=True)
parser.add_argument('--evidence', type=Path, required=True)
parser.add_argument('--suite', choices=['conversation-tab-actions', 'conversation-tabs'], default='conversation-tab-actions')
args = parser.parse_args()
root = Path('/Users/dragonfly/codeproject/Dravion')
app, package, evidence = args.app.resolve(), args.package.resolve(), args.evidence.resolve()
expected = json.loads(package.read_text())
evidence.mkdir(exist_ok=False)

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def identity():
    return {
        'build': plistlib.loads((app / 'Contents/Info.plist').read_bytes())['CFBundleVersion'],
        'appArchiveSHA256': sha(app / 'Contents/Resources/app.asar'),
        'nativeHostSHA256': sha(app / 'Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost'),
    }

before = identity()
assert all(before[key] == expected[key] for key in before)
environment = dict(os.environ, DRAVION_SMOKE_OUTPUT=str(evidence),
                   DRAVION_SMOKE_BINARY=str(app / 'Contents/MacOS/Dravion'))
environment.pop('DRAVION_NATIVE_HOST', None)
command = ['node', 'apps/desktop-client/scripts/smoke-electron.mjs', '--' + args.suite]
started = time.monotonic()
with (evidence / 'test.log').open('w') as log:
    process = subprocess.Popen(command, cwd=root, env=environment, stdout=log,
                               stderr=subprocess.STDOUT, start_new_session=True)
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
          'before': before, 'after': after, 'bundleUnchangedDuringTest': before == after,
          'packageRecord': str(package.relative_to(root)), 'packageRecordSHA256': sha(package)}
(evidence / 'bundle-verification.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps(record, indent=2))
raise SystemExit(0 if passed else 1)
