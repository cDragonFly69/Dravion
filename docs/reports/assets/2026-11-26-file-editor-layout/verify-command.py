"""Record a test command with the repository's 60-second process-group limit."""
import argparse
import json
import os
from pathlib import Path
import signal
import subprocess
import time

parser = argparse.ArgumentParser()
parser.add_argument('--output', type=Path, required=True)
parser.add_argument('command', nargs=argparse.REMAINDER)
args = parser.parse_args()
command = args.command[1:] if args.command[:1] == ['--'] else args.command
if not command:
    parser.error('A test command is required')
args.output.mkdir(parents=True, exist_ok=False)
started = time.monotonic()
with (args.output / 'output.log').open('w') as log:
    process = subprocess.Popen(command, stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
    try:
        code = process.wait(timeout=60)
    except subprocess.TimeoutExpired:
        os.killpg(process.pid, signal.SIGKILL)
        process.wait()
        code = 124
record = {'command': command, 'exitCode': code, 'seconds': round(time.monotonic() - started, 3), 'hardTimeoutSeconds': 60}
(args.output / 'result.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps(record), flush=True)
print('\n'.join((args.output / 'output.log').read_text().splitlines()[-15:]), flush=True)
raise SystemExit(code)
