"""Run the real changed-code gate without modifying the user's Git index."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys

root = Path.cwd()
evidence = Path(__file__).resolve().parent
state = json.loads((evidence / 'release-state.json').read_text())
env = {**os.environ, 'GIT_DIR': state['gitDir'],
       'GIT_INDEX_FILE': str(Path(state['gitDir']) / 'index'), 'GIT_WORK_TREE': str(root)}
files = json.loads((evidence / 'selected-files.json').read_text()) + [
    'config/dravion-upstream-patches.json', 'config/dravion-migration-sources.json',
    'docs/requirements.md', 'docs/source-provenance.md', 'docs/milestones/OT-desktop.md']
assert hashlib.sha256((root / '.git/index').read_bytes()).hexdigest() == state['realIndexSha256']
subprocess.run(['git', 'add', '--', *files], env=env, check=True)
patch = subprocess.check_output(['git', 'diff', '--binary', state['base']], env=env)
(evidence / 'source-changes.diff').write_bytes(patch)
changed = subprocess.check_output(['git', 'diff', '--name-only', state['base']], env=env, text=True).splitlines()
(evidence / 'source-changes.json').write_text(json.dumps({
    'files': {name: hashlib.sha256((root / name).read_bytes()).hexdigest() for name in changed},
    'base': state['base'], 'realIndexSha256': state['realIndexSha256']}, indent=2) + '\n')
command = ['python3', str(evidence / 'run-check.py'), '--name', sys.argv[1] if len(sys.argv) > 1 else 'gate',
           '--timeout', '900', '--isolate', '--', 'timeout', '900', 'pnpm', 'check:changed',
           '--base=' + state['base'], '--timeout=1', '--max-workers=2']
result = subprocess.run(command, env=env)
assert hashlib.sha256((root / '.git/index').read_bytes()).hexdigest() == state['realIndexSha256']
raise SystemExit(result.returncode)
