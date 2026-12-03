"""Run one desktop acceptance suite with isolated data and retained failure output."""
import argparse
import json
import os
from pathlib import Path
import signal
import subprocess
import time

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--output', type=Path, required=True)
parser.add_argument('--app', type=Path)
parser.add_argument('--native', type=Path)
parser.add_argument('--suite', default='employee-conversations')
args = parser.parse_args()
output = args.output.resolve()
if output.exists():
    raise SystemExit('Preserve previous evidence: ' + str(output))
environment = dict(os.environ, DRAVION_SMOKE_OUTPUT=str(output), DRAVION_WORKSPACE_FIXTURE='1')
if args.app:
    environment['DRAVION_SMOKE_BINARY'] = str(args.app.resolve() / 'Contents/MacOS/Dravion')
    environment['DRAVION_NATIVE_HOST'] = str(args.app.resolve() / 'Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost')
elif args.native:
    environment['DRAVION_NATIVE_HOST'] = str(args.native.resolve())
command = ['node', 'apps/desktop-client/scripts/smoke-electron.mjs', '--' + args.suite]
started = time.monotonic()
with output.with_suffix('.log').open('w') as log:
    process = subprocess.Popen(command, cwd=args.root, env=environment, stdout=log,
                               stderr=subprocess.STDOUT, start_new_session=True)
    try:
        code = process.wait(timeout=60)
    except subprocess.TimeoutExpired:
        os.killpg(process.pid, signal.SIGTERM)
        try:
            process.wait(timeout=10)
        except subprocess.TimeoutExpired:
            os.killpg(process.pid, signal.SIGKILL); process.wait()
        code = 124
result = {'command': command, 'exitCode': code, 'seconds': round(time.monotonic() - started, 3), 'hardTimeoutSeconds': 60}
output.with_suffix('.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps(result), flush=True)
raise SystemExit(code)
