"""Run hidden packaged checks with isolated profiles, preserving each result."""
from pathlib import Path
import subprocess
import sys

root = Path.cwd()
evidence = Path(__file__).resolve().parent
app = str((root / '.dravion/orca-refresh-release/package/mac-arm64/Dravion.app').resolve())
assets = evidence.parent
checks = [
    ('package-contents', 120, ['python3', str(evidence / 'verify-package.py'), app,
                             '1.4.214-local.20261129.orca-refresh']),
    ('packaged-accounts', 180, ['pnpm', 'exec', 'tsx', str(assets / '2026-11-29-codex-account-add/verify-app.ts'), app]),
    ('packaged-code-session', 180, ['pnpm', 'exec', 'tsx', str(assets / '2026-11-28-code-themes-conversations/verify-code-themes-electron.ts'),
                                  app, str(evidence / 'packaged-code-session')]),
    ('packaged-code-exit', 180, ['pnpm', 'exec', 'tsx', str(assets / '2026-11-29-code-exit-repair/probe-code-exit.ts'),
                               app, str(evidence / 'packaged-code-exit'), '--restricted'])
]
for name, deadline, command in checks:
    print('Running ' + name, flush=True)
    result = subprocess.run([sys.executable, str(evidence / 'run-check.py'), '--name', name,
                             '--timeout', str(deadline), '--', *command])
    if result.returncode:
        raise SystemExit(result.returncode)
