"""Compare this repair using isolated Git metadata; never change the real index."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile

root = Path.cwd()
evidence = Path(__file__).resolve().parent
state = json.loads((evidence / 'change-base.json').read_text())
git_dir = Path(tempfile.mkdtemp(prefix='dravion-code-command-gate-', dir='/private/tmp')) / 'git'
subprocess.run(['git', 'init', '--bare', '--quiet', str(git_dir)], check=True)
env = {**os.environ, 'GIT_DIR': str(git_dir), 'GIT_INDEX_FILE': str(git_dir / 'index'),
       'GIT_WORK_TREE': str(root), 'GIT_AUTHOR_NAME': 'Verification',
       'GIT_AUTHOR_EMAIL': 'verification@localhost', 'GIT_COMMITTER_NAME': 'Verification',
       'GIT_COMMITTER_EMAIL': 'verification@localhost'}


def git(*args, input=None):
    return subprocess.check_output(['git', *args], input=input, env=env).decode().strip()


inputs = ['src', 'config', 'tests', 'native', 'cloud', 'mobile', 'scripts', 'resources', '.github',
          'package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'tsconfig.json',
          'electron.vite.config.ts', '.oxfmtrc.json', '.oxlintrc.json']
git('add', '--', *(name for name in inputs if (root / name).exists()))
for name in state['files']:
    obj = git('hash-object', '-w', '--stdin', input=(evidence / state['beforeRoot'] / name).read_bytes())
    git('update-index', '--add', '--cacheinfo', f'100644,{obj},{name}')
base = git('commit-tree', git('write-tree'), input=b'Before Code command readiness repair\n')
git('update-ref', 'HEAD', base)
untracked = subprocess.check_output(['git', 'ls-files', '--others', '--exclude-standard', '-z'], env=env).decode().split('\0')
def literal(name):
    return ''.join('\\' + character if character in '*?[]\\' else character for character in name)
(git_dir / 'info/exclude').write_text('\n'.join('/' + literal(name) for name in untracked if name) + '\n/docs/reports/\n')
changed = git('diff', '--name-only', 'HEAD').splitlines()
assert sorted(changed) == sorted(state['files']), changed
index_hash = lambda: hashlib.sha256((root / '.git/index').read_bytes()).hexdigest()
assert index_hash() == state['realIndexSha256']
(evidence / 'gate-base.json').write_text(json.dumps({'gitDir': str(git_dir), 'base': base,
    'files': changed, 'realIndexSha256': index_hash()}, indent=2) + '\n')
result = subprocess.run(['python3', str(evidence / 'run-check.py'), '--name', 'gate-final',
                         '--timeout', '900', '--isolate', '--', 'timeout', '900',
                         'pnpm', 'check:changed', '--base=HEAD', '--timeout=1'], env=env)
assert index_hash() == state['realIndexSha256']
raise SystemExit(result.returncode)
