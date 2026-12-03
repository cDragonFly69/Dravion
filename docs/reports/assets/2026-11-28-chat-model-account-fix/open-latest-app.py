"""Open the verified build after the existing app reports no unfinished agent work."""
from pathlib import Path
import json
import subprocess

root = Path.cwd()
evidence = root / 'docs/reports/assets/2026-11-28-chat-model-account-fix'
node = root / '.dravion/orca-toolchain/node_modules/.bin/node'
inspection = subprocess.run([str(node), str(evidence / 'inspect-running-app.mjs')],
                            capture_output=True, text=True, check=True, timeout=15)
state = json.loads(inspection.stdout)
(evidence / 'app-before-open.json').write_text(json.dumps(state, indent=2) + '\n')
assert state['reachable'] and not state['truncated'], 'Current work state cannot be verified'
assert all(name == 'done' or count == 0 for name, count in state['states'].items()), 'Old app has unfinished work; leave it running'
app = root / '.dravion/chat-model-account-fix/package/mac-arm64/Dravion.app'
result = subprocess.run(['/usr/bin/swift', '-module-cache-path', '/private/tmp/dravion-chat-open-swift-cache',
                         str(evidence / 'open-latest-app.swift'), str(app), str(state['app']['pid']),
                         str(evidence / 'visible-app.json')], timeout=55)
raise SystemExit(result.returncode)
