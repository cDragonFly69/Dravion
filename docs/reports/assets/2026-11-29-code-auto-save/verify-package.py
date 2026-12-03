import json
from pathlib import Path

source = Path(__file__).resolve().parent.parent / '2026-11-29-code-resize-stable-signing/verify-package.py'
exec(compile(source.read_text(), str(source), 'exec'))

record['passed'] = False
try:
    manifest = json.loads((resources / 'code-workbench-extension/package.json').read_text())
    assert manifest['version'] == '1.1.4'
    assert manifest['contributes']['configurationDefaults']['files.autoSave'] == 'afterDelay'
    assert manifest['contributes']['configurationDefaults']['files.autoSaveDelay'] == 1000
    extension_hashes = {}
    for name in ('package.json', 'extension.cjs'):
        original = root / 'resources/code-workbench-extension' / name
        packaged = resources / 'code-workbench-extension' / name
        builtin = resources / 'code-server-runtime/lib/vscode/extensions/dravion-workbench' / name
        assert original.read_bytes() == packaged.read_bytes() == builtin.read_bytes(), name
        extension_hashes[name] = digest(packaged)
    record['autoSaveDefaults'] = manifest['contributes']['configurationDefaults']
    record['extensionVersion'] = manifest['version']
    record['extensionSha256'] = extension_hashes
    record['passed'] = True
finally:
    (evidence / 'package-result.json').write_text(json.dumps(record, indent=2) + '\n')
    print(json.dumps(record))
