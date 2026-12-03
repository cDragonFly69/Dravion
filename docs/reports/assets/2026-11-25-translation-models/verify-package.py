"""Run the existing acceptance gates against one signed translation-model candidate."""
import argparse
import json
import os
from pathlib import Path
import signal
import subprocess
import time

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--app', type=Path, required=True)
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--evidence', type=Path, required=True)
args = parser.parse_args()
root, app, evidence = args.root.resolve(), args.app.resolve(), args.evidence.resolve()
native = app / 'Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost'
commands = [
    ('packaged-settings', ['node', 'apps/desktop-client/scripts/smoke-electron.mjs', '--settings-consolidation']),
    ('packaged-workspace', ['node', 'apps/desktop-client/scripts/smoke-electron.mjs', '--workspace-authority']),
    ('packaged-composer', ['node', 'apps/desktop-client/scripts/smoke-electron.mjs', '--composer-controls']),
    ('packaged-long-task', ['node', 'apps/desktop-client/scripts/smoke-electron.mjs', '--long-task']),
    ('packaged-protocol', ['node', '--import', 'tsx', 'apps/desktop-client/scripts/smoke-translation-protocols.ts']),
]
results = []
for name, command in commands:
    target = evidence / name
    if target.exists():
        raise SystemExit('Keep previous evidence; choose a new directory: ' + str(target))
    environment = dict(os.environ, DRAVION_SMOKE_OUTPUT=str(target),
                       DRAVION_SMOKE_BINARY=str(app / 'Contents/MacOS/Dravion'),
                       DRAVION_WORKSPACE_FIXTURE='1', DRAVION_NATIVE_HOST=str(native))
    started = time.monotonic()
    with (evidence / (name + '.log')).open('w') as log:
        process = subprocess.Popen(command, cwd=root, env=environment, stdout=log,
                                   stderr=subprocess.STDOUT, start_new_session=True)
        try:
            code = process.wait(timeout=60)
        except subprocess.TimeoutExpired:
            os.killpg(process.pid, signal.SIGTERM)
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                os.killpg(process.pid, signal.SIGKILL)
                process.wait()
            code = 124
    result = {'name': name, 'command': command, 'exitCode': code, 'seconds': round(time.monotonic() - started, 3)}
    results.append(result)
    (evidence / 'package-gates.json').write_text(json.dumps(results, indent=2) + '\n')
    print(json.dumps(result), flush=True)
    if code:
        raise SystemExit(code)
