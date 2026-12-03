"""Copy source-only build inputs to a fresh temporary checkout; never copy dotenv or user data."""
import json
from pathlib import Path
import shutil
import tempfile

source = Path('/Users/dragonfly/codeproject/pipinew1/pipinew')
base = Path(tempfile.mkdtemp(prefix='dravion-taro-build-', dir='/private/tmp'))
target = base / 'pipinew'
target.mkdir()
excluded = shutil.ignore_patterns('.env*', '*.log', '*.db', '*.sqlite*', '__pycache__', '.DS_Store')
for name in ['src', 'config', 'scripts']:
    shutil.copytree(source / name, target / name, ignore=excluded)
for name in ['package.json', 'babel.config.js', 'android-release.json', 'project.config.json', 'tsconfig.json', 'vitest.config.ts']:
    shutil.copyfile(source / name, target / name)
# Keep generated dependency caches in the fixture; installed packages remain read-only.
(target / 'node_modules').mkdir()
for package in (source / 'node_modules').iterdir():
    if package.name not in ['.cache', '.vite', '.vite-temp']:
        (target / 'node_modules' / package.name).symlink_to(package, target_is_directory=package.is_dir())
resources = base / 'backend/src/main/resources'
resources.mkdir(parents=True)
for name in ['currency', 'fitness']:
    (resources / name).symlink_to(source.parent / 'backend/src/main/resources' / name, target_is_directory=True)
result = {'fixture': str(target), 'source': str(source), 'copiedDirectories': ['src', 'config', 'scripts'], 'dotenvCopied': False, 'distCopied': False}
(Path(__file__).resolve().parent / 'build-fixture.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps(result, indent=2))
