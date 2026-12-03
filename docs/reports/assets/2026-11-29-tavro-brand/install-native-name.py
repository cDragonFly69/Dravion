"""Install the verified name resources after the user-visible app has quit normally."""
import hashlib
import json
import shutil
import subprocess
from pathlib import Path

root = Path(__file__).resolve().parents[4]
evidence = Path(__file__).resolve().parent
source = root / '.dravion/tavro-brand/package/mac-arm64/Tavro.app/Contents'
destination = Path('/Applications/Tavro.app/Contents')
digest = lambda file: hashlib.sha256(file.read_bytes()).hexdigest()
processes = subprocess.check_output(['ps', '-axo', 'pid=,comm='], text=True)
if any(line.split(maxsplit=1)[-1] == str(destination / 'MacOS/Tavro') for line in processes.splitlines()):
    raise RuntimeError('Tavro must finish its normal quit before installing the name resources')
expected = '01702332143acdef0befb5cad4a661fb118310c5cc6e9bb5cadde134a0b47bbb'
for contents in [source, destination]:
    assert digest(contents / 'Resources/app.asar') == expected
subprocess.run(['codesign', '--verify', '--deep', '--strict', str(source.parent)], check=True)
for directory in (source / 'Resources').glob('*.lproj'):
    shutil.copytree(directory, destination / 'Resources' / directory.name, dirs_exist_ok=True)
shutil.copy2(source / 'MacOS/Tavro', destination / 'MacOS/Tavro')
shutil.copytree(source / '_CodeSignature', destination / '_CodeSignature', dirs_exist_ok=True)
subprocess.run(['codesign', '--verify', '--deep', '--strict', str(destination.parent)], check=True)
assert digest(destination / 'Resources/app.asar') == expected
record = json.loads((evidence / 'installation.json').read_text())
record['opened'] = False
record['visibleWindowVerified'] = False
record['nativeNameResourcesInstalled'] = True
record['nativeNameInstallVerified'] = True
record['nativeNameInstallScope'] = 'Localized names, matching executable signature and root resource seal; no application JavaScript or user data changed'
(evidence / 'installation.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps({'installed': True, 'signatureVerified': True, 'unchangedAsarSha256': expected}))
