"""Record this build before packaging; later builds may replace the shared out directory."""
import hashlib
import json
from pathlib import Path

root = Path.cwd()
evidence = Path(__file__).resolve().parent
files = {}
for directory in ('out/main', 'out/preload', 'out/renderer', 'resources/licenses/openmausbot', 'resources/licenses/model-provider-icons', 'resources/licenses/pulse'):
    for path in (root / directory).rglob('*'):
        if path.is_file() and path.suffix != '.map' and '.vite' not in path.parts:
            files[str(path.relative_to(root))] = hashlib.sha256(path.read_bytes()).hexdigest()
sources = json.loads((root / '.dravion/antigravity-quota-catalog/source-files.json').read_text())
record = {
    'files': files,
    'sources': {name: hashlib.sha256((root / name).read_bytes()).hexdigest() for name in sources if name.startswith('src/')},
}
(evidence / 'build-manifest.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps({'frozenFiles': len(files), 'productSources': len(record['sources'])}))
