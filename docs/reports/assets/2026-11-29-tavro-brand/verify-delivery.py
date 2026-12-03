"""Check the signed bundle before running its isolated UI acceptance."""
from pathlib import Path
import subprocess
import sys

evidence = Path(__file__).resolve().parent
app = '.dravion/tavro-brand/package/mac-arm64/Tavro.app'
loader = '/private/tmp/dravion-orca-pnpm-store/v11/links/@/tsx/4.23.15/dd1ba773ad27967bd531bf8ce3d1185017e15dfb36e0be6254ee9ab4ded8bf9d/node_modules/tsx/dist/loader.mjs'
for name, seconds, command in [
    ('package-content-finalized', 180, [sys.executable, str(evidence / 'verify-package.py'), app]),
    ('packaged-ui-finalized', 240, ['node', '--import', loader, str(evidence / 'verify-app.mts'), app, str(evidence / 'packaged-finalized')]),
]:
    subprocess.run([sys.executable, str(evidence / 'run-check.py'), '--name', name, '--timeout', str(seconds), '--', *command], check=True, timeout=seconds+10)
