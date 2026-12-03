"""Run the combined continuation checks; preserve the 60-second test process-group limit."""
import json
import os
from pathlib import Path
import signal
import subprocess
import sys
import time

root = Path(__file__).resolve().parents[4]
work = Path('/tmp/dravion-two-task-final-20261109')
work.mkdir(exist_ok=True)
mode = sys.argv[1]
commands = {
    'build': ['swift', 'build', '--build-tests'],
    'targeted': ['swift', 'test', '--skip-build', '--filter',
        'WorkingEmployeesTests|RelaySessionListTests|RelaySessionNavigationTests|ToolActivityTests|WorkforceProgressTests|WorkforceActivityTests|TurnChangesTests|RelayCodexTests|CodexCLITests|RelayTurnPresentationTests|RelayFollowBottomTests|RelayTerminalTests'],
    'sessions': ['swift', 'test', '--skip-build', '--filter', 'RelaySessionTests'],
    'repository': ['npm', 'run', 'verify'],
    'bundle': ['python3', 'Scripts/bundle.py'],
}
command = commands[mode]
limit = 900 if mode in ('build', 'bundle') else 60
started = time.monotonic()
log = work / (mode + '.log')
with log.open('w') as output:
    process = subprocess.Popen(command, cwd=root if mode == 'repository' else root/'platforms/desktop',
        env=dict(os.environ, DEVELOPER_DIR='/Applications/Xcode.app/Contents/Developer'),
        stdout=output, stderr=subprocess.STDOUT, start_new_session=True)
    try:
        code = process.wait(timeout=limit)
    except subprocess.TimeoutExpired:
        os.killpg(process.pid, signal.SIGKILL)
        process.wait()
        code = 124
lines = log.read_text(errors='replace').splitlines()
result = {'command': command, 'exit': code, 'seconds': round(time.monotonic()-started, 3),
    'hard_timeout_seconds': limit, 'log': str(log),
    'conclusions': [line for line in lines if any(token in line for token in
        ['Test run with', 'tests passed', 'tests failed', 'Build complete', 'error:', 'Expectation failed',
         'Test Files', 'Tests ', 'Duration ', 'failed after', 'skipped:'])]}
(Path(__file__).parent/(mode+'-result.json')).write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(result,ensure_ascii=False,indent=2))
raise SystemExit(code)
