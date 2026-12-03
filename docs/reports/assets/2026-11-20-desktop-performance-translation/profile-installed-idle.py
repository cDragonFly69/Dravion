"""Sample only the installed app's process CPU time, without reading user content."""
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import plistlib
import subprocess
import time

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args()
app = Path('/Applications/Dravion.app')
build = plistlib.loads((app / 'Contents/Info.plist').read_bytes())['CFBundleVersion']
pids = subprocess.check_output(['pgrep', '-f', '^/Applications/Dravion.app/Contents/MacOS/Dravion( |$)'], text=True).split()
if len(pids) != 1:
    raise SystemExit('Expected one installed main process')
pid = pids[0]

def cpu_seconds():
    raw = subprocess.check_output(['ps', '-p', pid, '-o', 'time='], text=True).strip()
    parts = raw.split(':')
    return sum(float(value) * 60 ** index for index, value in enumerate(reversed(parts)))

start_cpu, start_time = cpu_seconds(), time.monotonic()
time.sleep(10)
elapsed, cpu = time.monotonic() - start_time, cpu_seconds() - start_cpu
current = plistlib.loads((app / 'Contents/Info.plist').read_bytes())['CFBundleVersion']
if current != build:
    raise SystemExit('App changed during sampling')
record = {'recordedAt': datetime.now(timezone.utc).isoformat(), 'build': build,
          'scope': 'Installed main process, uninstrumented idle window; load and native/renderer CPU excluded.',
          'elapsedSeconds': round(elapsed, 3), 'mainCPUSeconds': round(cpu, 3),
          'mainCPUPercentOfOneCore': round(cpu / elapsed * 100, 2), 'readUserContent': False}
args.output.write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps(record))
