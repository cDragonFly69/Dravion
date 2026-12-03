"""Update only localized native names in the verified package, then seal its signature."""
import hashlib
import json
import subprocess
from pathlib import Path

root = Path(__file__).resolve().parents[4]
evidence = Path(__file__).resolve().parent
app = root / '.dravion/tavro-brand/package/mac-arm64/Tavro.app'
contents = app / 'Contents'
digest = lambda file: hashlib.sha256(file.read_bytes()).hexdigest()
protected = ['Info.plist', 'Resources/app.asar', 'Resources/icon.icns', 'MacOS/Tavro']
before = {name: digest(contents / name) for name in protected}
assert before['Resources/app.asar'] == '01702332143acdef0befb5cad4a661fb118310c5cc6e9bb5cadde134a0b47bbb'
script = "const { writeMacLocalizedAppName } = require('./config/scripts/desktop-distribution/macos/macos-localized-app-name.cjs'); console.log(JSON.stringify(writeMacLocalizedAppName(process.argv[1], 'Tavro')))"
locales = json.loads(subprocess.check_output([str(root / '.dravion/orca-toolchain/node_modules/.bin/node'), '-e', script, str(app)], cwd=root, text=True))
subprocess.run(['/usr/bin/codesign', '--force', '--sign', '-', '--timestamp=none', '--preserve-metadata=entitlements,requirements,flags', str(app)], check=True)
subprocess.run(['/usr/bin/codesign', '--verify', '--deep', '--strict', str(app)], check=True)
after = {name: digest(contents / name) for name in protected}
assert before == after
record = {'passed': True, 'protectedFilesUnchanged': before, 'localizedNativeName': 'Tavro', 'locales': locales, 'rootSignatureVerified': True, 'scope': 'Native display resources only; existing verified JavaScript, executables, encryption identity and nested signatures preserved'}
(evidence / 'native-name-finalization.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps(record))
