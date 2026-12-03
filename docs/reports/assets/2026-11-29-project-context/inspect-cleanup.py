"""Inspect this task's hidden test processes before removing its abandoned fixtures."""
import json
import os
from pathlib import Path
import shutil
import subprocess

root = Path.cwd()
evidence = Path(__file__).resolve().parent
app = str(root / '.dravion/project-context/package/mac-arm64/Dravion.app')
output = subprocess.run(
    ['ps', '-axo', 'pid=,ppid=,command='],
    capture_output=True, text=True, check=True, timeout=10,
).stdout
processes = []
for line in output.splitlines():
    pid, ppid, command = line.strip().split(maxsplit=2)
    processes.append({'pid': int(pid), 'ppid': int(ppid), 'command': command})
parents = {item['pid']: item['ppid'] for item in processes}
ancestors = set()
pid = os.getpid()
while pid > 0 and pid not in ancestors:
    ancestors.add(pid)
    pid = parents.get(pid, 0)
matching = [
    item for item in processes
    if item['pid'] not in ancestors
    and ('/private/tmp/dravion-project-context-' in item['command'] or app in item['command'])
]
record = {'remainingTestProcesses': matching, 'removedFixtures': [], 'unrecognized': []}
try:
    assert not matching, 'Task-owned test processes are still running; inspect before cleanup.'
    for directory in Path('/private/tmp').glob('dravion-project-context-*'):
        fixture_markers = ['claude-scripted-cli.mjs', 'codex-scripted-cli.mjs', 'profile', 'application']
        recognized = (directory / 'picker-fixture-project').is_dir() or all(
            (directory / marker).exists() for marker in fixture_markers
        )
        if directory.is_symlink() or not recognized:
            record['unrecognized'].append(str(directory))
            continue
        shutil.rmtree(directory)
        record['removedFixtures'].append(str(directory))
    record['passed'] = not record['unrecognized']
finally:
    (evidence / 'cleanup-result.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps(record))
