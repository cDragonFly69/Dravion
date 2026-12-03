import hashlib
import json
from pathlib import Path
import plistlib
import subprocess

root = Path('/Users/dragonfly/codeproject/Dravion')
evidence = root / 'docs/reports/assets/2026-11-25-chat-routine-status/package-final'
bundle = root / 'apps/desktop-client/.build/chat-routine-status-release-final/mac-arm64/Dravion.app'
excluded = 'apps/desktop-client/scripts/smoke-markdown-layout.mjs'
before = json.loads((evidence / 'source-before-build.json').read_text())
after = json.loads((evidence / 'source-after-build.json').read_text())
assert before['files'].keys() == after['files'].keys()
changed = [name for name in before['files'] if before['files'][name] != after['files'][name]]
assert changed == [excluded], changed

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

files = {name: digest for name, digest in before['files'].items() if name != excluded}
assert files == {name: digest for name, digest in after['files'].items() if name != excluded}
assert all((root / name).is_file() and sha(root / name) == digest for name, digest in files.items())
archive_check = subprocess.run(['node', '--input-type=module', '-e', '''
import { listPackage } from '@electron/asar';
const entries = listPackage(process.argv[1]);
if (entries.some(name => name.includes('smoke-markdown-layout') || name.startsWith('/scripts/'))) process.exit(1);
console.log(JSON.stringify({archiveEntryCount:entries.length,verificationScriptBundled:false,scriptEntries:[]}));
''', str(bundle / 'Contents/Resources/app.asar')], cwd=root, check=True, capture_output=True, text=True)
assert not list((bundle / 'Contents/Resources/dravion').rglob('smoke-markdown-layout.mjs'))
subprocess.run(['codesign', '--verify', '--deep', '--strict', str(bundle)], check=True)
combined = hashlib.sha256(json.dumps(files, sort_keys=True, separators=(',', ':')).encode()).hexdigest()
review = {
    'reason': 'Concurrent edits are limited to an unrelated verification script, which is absent from the packaged application and extra resources.',
    'fullInventoryStableDuringBuild': False,
    'excludedVerificationScript': {'path': excluded, 'beforeSHA256': before['files'][excluded], 'afterSHA256': after['files'][excluded]},
    'archiveCheck': json.loads(archive_check.stdout),
    'extraResourcesContainExcludedScript': False,
    'remainingInputCount': len(files),
    'remainingInputsStableDuringBuildAndReview': True,
    'originalBeforeInventory': 'source-before-build.json',
    'originalAfterInventory': 'source-after-build.json',
}
(evidence / 'input-scope-review.json').write_text(json.dumps(review, indent=2) + '\n')
manifest = {'algorithm': 'SHA-256', 'roots': before['roots'], 'files': files, 'combined': combined,
            'scopeReview': 'input-scope-review.json'}
(evidence / 'reviewed-source-inputs.json').write_text(json.dumps(manifest, indent=2) + '\n')
info = plistlib.loads((bundle / 'Contents/Info.plist').read_bytes())
previous = plistlib.loads(Path('/Applications/Dravion.app/Contents/Info.plist').read_bytes())['CFBundleVersion']
record = {
    'version': info['CFBundleShortVersionString'], 'build': info['CFBundleVersion'],
    'bundleID': info['CFBundleIdentifier'], 'previousInstalledBuild': previous,
    'appArchiveSHA256': sha(bundle / 'Contents/Resources/app.asar'),
    'nativeHostSHA256': sha(bundle / 'Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost'),
    'strictSignatureVerified': True,
    'sourceInputScope': 'Reviewed inputs excluding one unbundled verification script; see input-scope-review.json for the full-inventory difference.',
    'fullInventoryStableDuringBuild': False,
    'sourceInputsStableDuringBuild': True,
    'sourceInputCount': len(files), 'sourceInputSHA256': combined,
    'usedExistingElectronDistribution': True,
    'package': {'status': 'signed candidate validated after explicit input scope review', 'originalWrapperExitCode': 1,
                'originalFailure': 'Only smoke-markdown-layout.mjs changed during packaging'},
}
(evidence / 'build.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps(record))
