"""Reuse the local signing pipeline with an isolated packaging profile."""
import subprocess
import sys
import tempfile
from pathlib import Path

evidence = Path(__file__).resolve().parent
root = evidence.parents[3]
with tempfile.TemporaryDirectory(prefix='tavro-question-card-package-') as profile:
    result = subprocess.run([
        sys.executable, str(evidence / 'run-check.py'),
        '--name', 'package', '--append', '--timeout', '900', '--', 'env',
        'DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer',
        'TAVRO_USER_DATA_PATH=' + profile,
        'npm_package_config_node_gyp_nodedir=/Users/dragonfly/Library/Caches/node-gyp/24.22.3',
        'timeout', '900', 'node',
        'config/scripts/desktop-distribution/macos/build-mac-local.mjs',
        'dir', '--arm64',
        '--config.directories.output=.dravion/question-card-app-install/package',
        '--config.electronDist=node_modules/electron/dist',
        '--config.mac.timestamp=none', '--publish', 'never',
    ], cwd=root)
raise SystemExit(result.returncode)
