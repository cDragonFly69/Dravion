import hashlib
import json
import os
from pathlib import Path
import shutil

evidence = Path(__file__).resolve().parent
record = json.loads((evidence / 'release-snapshot.json').read_text())
root = Path(record['sourceRoot'])
stage = Path(record['snapshotRoot'])
supplements = []
for directory in [
    'src/main/runtime/rpc/methods/orchestration/worker/release',
    'src/renderer/public/code-workbench',
]:
    for source in (root / directory).rglob('*'):
        if source.is_file():
            target = stage / source.relative_to(root)
            if not target.exists():
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(source, target)
                supplements.append(source.relative_to(root).as_posix())
for source in (root / 'mobile/src').rglob('*.generated.ts'):
    target = stage / source.relative_to(root)
    if not target.exists():
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)
        supplements.append(source.relative_to(root).as_posix())

# pnpm requires a real state directory; workspace links must resolve to the frozen tree.
dependencies = stage / 'node_modules'
assert dependencies.is_symlink()
dependencies.unlink()
excluded = {'.cache', '.vite', '.vite-temp', '.vitest-cache', '.pnpm-task-run-state-v1'}
def copy_links(source, target, omit_caches=True):
    if source.is_symlink():
        resolved = source.resolve()
        if resolved.is_relative_to(root / 'src'):
            resolved = stage / resolved.relative_to(root)
        os.symlink(resolved, target, target_is_directory=resolved.is_dir())
    elif source.is_dir():
        target.mkdir()
        for child in source.iterdir():
            if not omit_caches or child.name not in excluded:
                copy_links(child, target / child.name, omit_caches)
    else:
        shutil.copy2(source, target)
copy_links(root / 'node_modules', dependencies)
for directory in ['dist', 'node_modules']:
    copy_links(root / 'src/packages/process-host' / directory,
               stage / 'src/packages/process-host' / directory, omit_caches=False)
record['archiveSupplements'] = {
    name: hashlib.sha256((stage / name).read_bytes()).hexdigest() for name in supplements
}
record['archiveSupplementReason'] = 'Git ignored release source directory and generated workbench/mobile assets were omitted by git archive; copied unchanged existing files.'
record['dependenciesSharedReadOnly'] = ['external pnpm store', '.dravion/code-server-runtime']
record['workspaceDependencyValidation'] = 'The normal build-workspace-packages command must validate the copied compiler input/output stamp before using dist.'
(evidence / 'release-snapshot.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps({'supplementedFiles': len(supplements), 'dependencyDirectoryIsolated': True}))
