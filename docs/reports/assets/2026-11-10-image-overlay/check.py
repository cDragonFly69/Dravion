"""Reproduce the image-overlay delivery with a 60-second test process-group limit."""
import json
import os
from pathlib import Path
import signal
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[4]
WORK = Path('/tmp/dravion-image-overlay-20261110')
WORK.mkdir(exist_ok=True)
mode = sys.argv[1]
commands = {
    'build': ['swift', 'build', '--build-tests'],
    'targeted': ['swift', 'test', '--skip-build', '--filter',
                 'RelayArtifactPreviewTests|RelayNavigationHistoryTests|KnowledgeNavTests|RelaySessionNavigationTests|RelaySessionListTests|RelaySessionSelectionTests|RelayInputHistoryKeysTests|RelayTerminalTests|RelayTurnPresentationTests'],
    'repository': ['npm', 'run', 'verify'],
    'bundle': ['python3', 'Scripts/bundle.py'],
}
command = commands[mode]
limit = 900 if mode in ('build', 'bundle') else 60
started = time.monotonic()
log = WORK / (mode + '.log')
with log.open('w') as output:
    process = subprocess.Popen(command, cwd=ROOT if mode == 'repository' else ROOT/'platforms/desktop',
        env=dict(os.environ, DEVELOPER_DIR='/Applications/Xcode.app/Contents/Developer'),
        stdout=output, stderr=subprocess.STDOUT, start_new_session=True)
    try:
        code = process.wait(timeout=limit)
    except subprocess.TimeoutExpired:
        os.killpg(process.pid, signal.SIGKILL)
        process.wait()
        code = 124
lines = log.read_text(errors='replace').splitlines()
result = dict(command=command, exit=code, seconds=round(time.monotonic()-started, 3),
              hardTimeout=limit, log=str(log), conclusions=[line for line in lines if any(token in line for token in
              ['Test run with', 'Build complete', 'error:', 'Expectation failed', 'Test Files', 'Tests ', 'Duration ', 'failed after'])])
(Path(__file__).parent/(mode+'-result.json')).write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n')
print(json.dumps(result, ensure_ascii=False, indent=2))
raise SystemExit(code)
