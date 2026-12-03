import hashlib
import json
import plistlib
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

evidence = Path(__file__).resolve().parent
record = {'passed': False, 'privateKeyExported': False, 'keychainPermissionsChanged': False}

def run(args):
    p = subprocess.run(args, capture_output=True, text=True, timeout=45)
    if p.returncode:
        raise RuntimeError(f'{args[0]} exited {p.returncode}: {p.stdout}{p.stderr}')
    return p.stdout + p.stderr

try:
    identities = re.findall(r'\b([A-F0-9]{40}) "([^"]+)"', run(['security', 'find-identity', '-v', '-p', 'codesigning']))
    assert len(identities) == 1, 'Certificate selection requires one unambiguous identity'
    identity, name = identities[0]
    record['identity'] = {'sha1': identity, 'name': name}
    with tempfile.TemporaryDirectory(prefix='tavro-signature-') as temporary:
        signatures = []
        for version in ['1.0.0', '1.0.1']:
            app = Path(temporary) / f'Probe-{version}.app'
            (app / 'Contents/MacOS').mkdir(parents=True)
            shutil.copyfile('/bin/echo', app / 'Contents/MacOS/Probe')
            (app / 'Contents/MacOS/Probe').chmod(0o755)
            (app / 'Contents/Info.plist').write_bytes(plistlib.dumps({
                'CFBundleIdentifier': 'com.stablyai.orca.signing-probe',
                'CFBundleExecutable': 'Probe', 'CFBundleName': 'Signing Probe',
                'CFBundlePackageType': 'APPL', 'CFBundleVersion': version
            }))
            run(['codesign', '--force', '--sign', identity, '--timestamp=none', str(app)])
            run(['codesign', '--verify', '--deep', '--strict', str(app)])
            details = run(['codesign', '-d', '--verbose=4', str(app)])
            requirement = re.search(r'^designated => (.+)$', run(['codesign', '-d', '-r-', str(app)]), re.MULTILINE)[1]
            signatures.append({'version': version, 'cdhash': re.search(r'CDHash=(\w+)', details)[1],
                'team': re.search(r'TeamIdentifier=(\w+)', details)[1], 'requirement': requirement})
        record['signatures'] = signatures
        assert signatures[0]['cdhash'] != signatures[1]['cdhash']
        assert signatures[0]['requirement'] == signatures[1]['requirement']
        assert 'cdhash' not in signatures[0]['requirement']
        record['signatures'] = signatures
        record['passed'] = True
except Exception as error:
    record['failure'] = str(error)
    raise
finally:
    (evidence / 'certificate-result.json').write_text(json.dumps(record, indent=2) + '\n')
    print(json.dumps(record))
