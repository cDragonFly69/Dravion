"""Plan then remove only inventoried builds and explicitly listed generated caches."""
import argparse
import datetime
import json
import os
from pathlib import Path
import shutil
import subprocess

root = Path.cwd().resolve()
evidence = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument('mode', choices=['plan', 'apply'])
args = parser.parse_args()
plan_file = evidence / 'cleanup-plan.json'


def checked(command, deadline=60):
    return subprocess.run(command, capture_output=True, text=True, timeout=deadline, check=True).stdout


def validate(path):
    allowed = [root / '.dravion', root / 'dist', root / '.cache', Path('/private/tmp')]
    assert any(path.is_relative_to(parent) and path != parent for parent in allowed), str(path)
    assert not path.is_symlink() and path.resolve() == path, f'Symlink path: {path}'
    protected = [root / '.dravion/orca-toolchain', root / '.dravion/code-server-runtime',
                 root / '.dravion/legacy-local-state', root / '.dravion/orca-refresh-release',
                 Path('/private/tmp/dravion-orca-pnpm-store'), Path('/private/tmp/dravion-cleanup-prechange')]
    assert not any(path == item or path.is_relative_to(item) or item.is_relative_to(path) for item in protected), str(path)


if args.mode == 'plan':
    candidates = {}
    inventory = json.loads((evidence / 'inventory-before.json').read_text())
    for bundle in inventory['bundles']:
        path = Path(bundle['path'])
        if path == Path('/Applications/Dravion.app'):
            continue
        target = path.parent if path.name == 'Electron.app' else path.parents[1]
        candidates[target] = 'Previously inventoried build; parent contains packaged artifacts only'
    for name in ['bots-workbuddy', 'ccs-selection', 'composer-network', 'icon-accounts', 'landing-home', 'live-models']:
        candidates[root / '.dravion' / name / 'out'] = 'Old generated Electron output copy'
    for name in ['code-default-codex/downloads', 'code-default-extensions/downloads',
                 'code-exit-repair/baseline-out', 'code-server-downloads', 'workbuddy-doubao/swift-module-cache']:
        candidates[root / '.dravion' / name] = 'Superseded downloads or generated build cache'
    for name in ['translation-settings', 'vite', 'typecheck']:
        candidates[root / '.cache' / name] = 'Regenerable local build/test cache'
    for name in ['dravion-app-build-20261127/clang-cache', 'dravion-chat-open-swift-cache',
                 'dravion-client-module-cache', 'dravion-doubao-clang-cache', 'dravion-routing-open-swift-cache',
                 'dravion-claude-fast-mode-renderer', 'dravion-cleanup-built-app',
                 'dravion-response-built-app', 'dravion-response-built-app-final',
                 'dravion-bot-brand-gate-apL0MK', 'dravion-bot-settings-gate-AYOpZy',
                 'dravion-bot-settings-gate-yxA7II', 'dravion-bots-workbuddy-gate.git',
                 'dravion-code-sync-gate-5nSPQM', 'dravion-picker-snapshot-gate-Q44Lt8',
                 'dravion-picker-snapshot-gate-YGajg3', 'dravion-picker-snapshot-gate-u7v8SA',
                 'dravion-product-cleanup-gate.git', 'dravion-provider-picker-gate.git',
                 'dravion-response-gate.git']:
        candidates[Path('/private/tmp') / name] = 'Known previous generated test copy, compiler cache or isolated gate metadata'
    rows = []
    for path, reason in sorted(candidates.items()):
        if not path.exists():
            continue
        validate(path)
        stat = path.stat()
        rows.append({'path': str(path), 'reason': reason, 'device': stat.st_dev, 'inode': stat.st_ino,
                     'allocatedKiB': int(checked(['du', '-sk', str(path)]).split()[0])})
    plan_file.write_text(json.dumps({'at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
                                    'entries': rows}, indent=2) + '\n')
    print(json.dumps({'entries': len(rows), 'allocatedGiB': round(sum(row['allocatedKiB'] for row in rows) / 1024**2, 3)}))
else:
    install = json.loads((evidence / 'installation.json').read_text())
    assert install['passed'] and Path(install['installedPath']).is_dir(), 'Verified installation required'
    record = {'at': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'removed': [], 'retained': [],
              'freeBytesBefore': shutil.disk_usage(root).free}
    try:
        for row in json.loads(plan_file.read_text())['entries']:
            path = Path(row['path'])
            validate(path)
            if not path.exists():
                record['retained'].append({**row, 'reason': 'Already absent; not counted as deleted'})
                continue
            stat = path.stat()
            assert (stat.st_dev, stat.st_ino) == (row['device'], row['inode']), f'Path replaced since inventory: {path}'
            try:
                usage = subprocess.run(['lsof', '-nP', '+D', str(path)], capture_output=True, text=True, timeout=30)
            except subprocess.TimeoutExpired:
                record['retained'].append({**row, 'reason': 'Process-use check timed out'})
                continue
            if usage.returncode not in (0, 1) or usage.stdout.strip() or usage.stderr.strip():
                record['retained'].append({**row, 'reason': 'In use or usage uncertain',
                                           'processCheck': {'code': usage.returncode, 'stdout': usage.stdout[:4000], 'stderr': usage.stderr[:4000]}})
                continue
            shutil.rmtree(path)
            assert not path.exists()
            record['removed'].append(row)
            print('Removed ' + str(path), flush=True)
    finally:
        record['freeBytesAfter'] = shutil.disk_usage(root).free
        record['removedAllocatedKiB'] = sum(row['allocatedKiB'] for row in record['removed'])
        (evidence / 'cleanup-result.json').write_text(json.dumps(record, indent=2) + '\n')
    print(json.dumps({'removed': len(record['removed']), 'retained': len(record['retained']),
                      'allocatedGiB': round(record['removedAllocatedKiB'] / 1024**2, 3)}))
