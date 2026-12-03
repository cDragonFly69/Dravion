"""Verify this delivery against the installed app and dispose of its duplicate build."""
from pathlib import Path
import hashlib
import json
import os
import plistlib
import re
import shutil
import socket
import subprocess

evidence = Path(__file__).resolve().parent
root = evidence.parents[3]
app = Path('/Applications/Dravion.app')
expected = json.loads((evidence / 'installation.json').read_text())
sources = json.loads((evidence / 'package/source-after-build.json').read_text())
built = json.loads((evidence / 'package/build.json').read_text())
sha = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
changed = [name for name, digest in sources['files'].items() if sha(root / name) != digest]
checks = {
    'installedBuildMatches': plistlib.loads((app / 'Contents/Info.plist').read_bytes())['CFBundleVersion'] == expected['build'],
    'installedArchiveMatches': sha(app / 'Contents/Resources/app.asar') == expected['appArchiveSHA256'] == built['appArchiveSHA256'],
    'installedNativeMatches': sha(app / 'Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost') == expected['nativeHostSHA256'],
    'strictSignatureVerified': subprocess.run(['codesign', '--verify', '--deep', '--strict', str(app)], capture_output=True).returncode == 0,
    'sourceInputsStillMatch': not changed,
    'installedSourceMatchesCandidate': expected['sourceInputSHA256'] == built['sourceInputSHA256'],
    'installationPreservedData': expected['status'] == 'passed' and all(expected['preserved'].values()),
}
fixtures = []
for path in sorted(evidence.glob('*/fixture-cleanup.json')):
    record = json.loads(path.read_text())
    running = []
    for pid in [record['pid'], *record.get('ownedTerminalPIDs', [])]:
        try:
            os.kill(pid, 0)
            running.append(pid)
        except ProcessLookupError:
            pass
    with socket.socket() as probe:
        probe.settimeout(.2)
        closed = probe.connect_ex(('127.0.0.1', record['debuggingPort'])) != 0
    fixtures.append({'evidence': str(path.relative_to(root)), 'noOwnedProcesses': not running,
                     'debugPortClosed': closed, 'temporaryDataRemoved': not Path(record['fixtureDirectory']).exists()})
checks['allFixturesDisposed'] = bool(fixtures) and all(all(item[key] for key in ('noOwnedProcesses', 'debugPortClosed', 'temporaryDataRemoved')) for item in fixtures)
checks['navigationDisposed'] = all(json.loads((evidence / 'navigation/cleanup.json').read_text()).values())
checks['installedWindowPassed'] = json.loads((evidence / 'installed/result.json').read_text())['result'] == 'passed'
checks['installedLongTaskPassed'] = json.loads((evidence / 'installed-long-task/result.json').read_text())['result'] == 'passed'
if not all(checks.values()):
    raise RuntimeError(json.dumps(checks))
duplicate = root / 'apps/desktop-client/release/message-focus-outline-20261125'
candidate = duplicate / 'mac-arm64/Dravion.app'
commands = subprocess.check_output(['ps', '-axo', 'command='], text=True, errors='replace')
if duplicate.is_symlink() or str(duplicate) + '/' in commands:
    raise RuntimeError('Duplicate release still in use or redirected')
if candidate.exists():
    assert plistlib.loads((candidate / 'Contents/Info.plist').read_bytes())['CFBundleVersion'] == built['build']
    assert sha(candidate / 'Contents/Resources/app.asar') == built['appArchiveSHA256']
    shutil.rmtree(duplicate)
(evidence / 'build-cleanup.json').write_text(json.dumps({'duplicatePath': str(duplicate), 'removed': not duplicate.exists(), 'installedAppPreserved': app.exists()}, indent=2) + '\n')
report = root / 'docs/reports/2026-11-25-message-focus-outline.md'
links = [target for target in re.findall(r'\]\(([^)]+)\)', report.read_text()) if '://' not in target]
checks['reportLinksExist'] = all(target.endswith('delivery-review.json') or (report.parent / target.split('#')[0]).exists() for target in links)
result = {'build': expected['build'], 'checks': checks, 'fixtures': fixtures, 'changedSources': changed, 'passed': all(checks.values())}
(evidence / 'delivery-review.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
print(json.dumps(result, ensure_ascii=False))
raise SystemExit(0 if result['passed'] else 1)
