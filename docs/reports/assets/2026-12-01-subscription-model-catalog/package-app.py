"""Build a signed local arm64 bundle with an isolated packaging probe profile."""
import json
import argparse
import subprocess
import sys
import tempfile
from pathlib import Path

evidence = Path(__file__).resolve().parent
root = evidence.parents[3]
identity = json.loads((root / '.dravion/macos-signing-identity.json').read_text())
parser = argparse.ArgumentParser()
parser.add_argument('--name', default='install-arm64-package')
args = parser.parse_args()
with tempfile.TemporaryDirectory(prefix='tavro-package-model-picker-') as profile:
    result = subprocess.run([
        sys.executable, str(evidence / 'run-check.py'),
        '--name', args.name, '--timeout', '900', '--', 'env',
        'DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer',
        'CSC_NAME=' + identity['sha1'],
        'TAVRO_USER_DATA_PATH=' + profile,
        'npm_package_config_node_gyp_nodedir=/Users/dragonfly/Library/Caches/node-gyp/24.22.3',
        'pnpm', 'exec', 'node',
        'config/scripts/desktop-distribution/macos/build-mac-local.mjs',
        'dir', '--arm64',
        '--config.directories.output=.dravion/subscription-model-catalog/package',
        '--config.electronDist=node_modules/electron/dist',
        '--config.mac.timestamp=none', '--publish', 'never'
    ], cwd=root)
raise SystemExit(result.returncode)
