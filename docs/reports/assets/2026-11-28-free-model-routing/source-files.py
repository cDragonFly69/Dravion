from pathlib import Path
import hashlib
import json
import subprocess
import sys

root = Path(__file__).resolve().parents[4]
baseline = root / '.dravion/free-model-routing/before'
new = [
    'src/shared/cc-switch/cc-switch-subscriptions.ts',
    'src/main/cc-switch/cc-switch-subscription-home.ts',
    'src/main/cc-switch/cc-switch-subscription.test.ts',
    'src/main/codex/structured/threads/codex-route-history-lineage.ts',
    'src/main/codex/structured/threads/codex-route-history-lineage.test.ts',
    'src/main/codex/structured/threads/codex-route-thread-open.test.ts',
    'src/renderer/src/components/native-chat/session/options/controls/native-chat-route-model-choices.ts',
]
paths = sorted(set(new + [str(p.relative_to(baseline)) for p in baseline.rglob('*') if p.is_file() and (root / p.relative_to(baseline)).read_bytes() != p.read_bytes()]))
if len(sys.argv) > 1:
    sources = [p for p in paths if p.endswith(('.ts', '.tsx', '.json'))]
    raise SystemExit(subprocess.call(['pnpm', 'exec', sys.argv[1], *sys.argv[2:], *sources], cwd=root))
print(json.dumps(paths, indent=2))
