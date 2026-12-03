"""Run existing isolated desktop acceptance gates against the network usage candidate."""
import argparse
import json
from pathlib import Path
import subprocess

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--app', type=Path, required=True)
parser.add_argument('--evidence', type=Path, required=True)
args = parser.parse_args()
results = []
for suite in ['request-usage', 'workspace-authority', 'composer-controls', 'long-task']:
    output = args.evidence / ('packaged-' + suite)
    command = ['python3', str(args.root / 'docs/reports/assets/2026-11-25-conversation-management/verify-window.py'),
               '--root', str(args.root), '--app', str(args.app), '--output', str(output), '--suite', suite]
    result = subprocess.run(command, cwd=args.root)
    results.append(json.loads(output.with_suffix('.json').read_text()))
    (args.evidence / 'package-gates.json').write_text(json.dumps(results, indent=2) + '\n')
    if result.returncode:
        raise SystemExit(result.returncode)
