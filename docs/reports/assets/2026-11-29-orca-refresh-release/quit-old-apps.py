"""Request normal macOS termination of the exact old Dravion bundles."""
import datetime
import json
import signal
import subprocess
import sys
import time
from pathlib import Path

evidence = Path(__file__).resolve().parent
before = json.loads((evidence / 'inventory-before.json').read_text())
bundles = {row['path'] for row in before['bundles'] if row['name'] == 'Dravion'}


def processes():
    result = subprocess.run(['ps', '-axo', 'pid=,ppid=,rss=,comm='], check=True,
                            capture_output=True, text=True, timeout=10)
    rows = []
    for line in result.stdout.splitlines():
        fields = line.strip().split(None, 3)
        if len(fields) == 4 and any(fields[3].startswith(bundle + '/') for bundle in bundles):
            rows.append(dict(pid=int(fields[0]), ppid=int(fields[1]), rssKiB=int(fields[2]), executable=fields[3]))
    return rows


record = {'at': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'before': processes(),
          'requests': [], 'passed': False}
try:
    for row in record['before']:
        if row['executable'] not in {bundle + '/Contents/MacOS/Dravion' for bundle in bundles}:
            continue
        if not any(current['pid'] == row['pid'] and current['executable'] == row['executable'] for current in processes()):
            continue
        script = ('ObjC.import("AppKit"); const app = $.NSRunningApplication.'
                  f'runningApplicationWithProcessIdentifier({row["pid"]}); '
                  'JSON.stringify({requested: !!app.terminate});')
        result = subprocess.run(['osascript', '-l', 'JavaScript', '-e', script],
                                capture_output=True, text=True, timeout=15, check=True)
        record['requests'].append({**row, 'response': result.stdout.strip()})
    deadline = time.monotonic() + 30
    while time.monotonic() < deadline:
        remaining = processes()
        mains = [row for row in remaining if row['executable'] in {bundle + '/Contents/MacOS/Dravion' for bundle in bundles}]
        if not mains:
            break
        time.sleep(0.5)
    else:
        raise RuntimeError('Normal quit remains pending. Preserve apps and data; do not force past unsaved-work protection.')
    # Crash reporting has no user task once every old main process exited.
    for row in processes():
        if row['ppid'] == 1 and row['executable'].endswith('/chrome_crashpad_handler'):
            import os
            os.kill(row['pid'], signal.SIGTERM)
            record['requests'].append({'pid': row['pid'], 'signal': 'SIGTERM', 'reason': 'orphaned old crash reporter'})
    deadline = time.monotonic() + 10
    while processes() and time.monotonic() < deadline:
        time.sleep(0.5)
    record['after'] = processes()
    record['passed'] = not record['after']
finally:
    record['after'] = processes()
    output = 'quit-old-apps-retry.json' if '--retry' in sys.argv else 'quit-old-apps.json'
    (evidence / output).write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps(record))
if not record['passed']:
    raise SystemExit('Old child processes remain; installation and cleanup must wait.')
