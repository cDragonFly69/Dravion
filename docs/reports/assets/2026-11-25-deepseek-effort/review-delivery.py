"""Audit the installed bundle, source identity and disposal of every fixture from this repair."""
from pathlib import Path
import hashlib
import json
import os
import plistlib
import re
import socket
import subprocess

evidence = Path(__file__).resolve().parent
root = evidence.parents[3]
app = Path('/Applications/Dravion.app')
built = json.loads((evidence / 'package/build.json').read_text())
installed = json.loads((evidence / 'installation.json').read_text())
sources = json.loads((evidence / 'package/source-after-build.json').read_text())
sha = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
changed = [name for name, digest in sources['files'].items() if not (root / name).is_file() or sha(root / name) != digest]
checks = {
    'installedBuildMatches': plistlib.loads((app / 'Contents/Info.plist').read_bytes())['CFBundleVersion'] == built['build'],
    'installedArchiveMatches': sha(app / 'Contents/Resources/app.asar') == built['appArchiveSHA256'],
    'installedNativeMatches': sha(app / 'Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost') == built['nativeHostSHA256'],
    'strictSignatureVerified': subprocess.run(['codesign', '--verify', '--deep', '--strict', str(app)], capture_output=True).returncode == 0,
    'sourceInputsStillMatch': not changed,
    'installationPreservedData': installed['status'] == 'passed' and all(installed['preserved'].values()),
    'extraBuildCopyRemoved': installed['extraBuildCopyRemoved'],
}
fixtures = []
for path in sorted(evidence.glob('*/fixture-cleanup.json')):
    record = json.loads(path.read_text())
    running = []
    for pid in [record['pid'], *record.get('ownedTerminalPIDs', [])]:
        try:
            os.kill(pid, 0); running.append(pid)
        except ProcessLookupError:
            pass
    with socket.socket() as probe:
        probe.settimeout(.2)
        closed = probe.connect_ex(('127.0.0.1', record['debuggingPort'])) != 0
    fixtures.append({'evidence': str(path.relative_to(root)), 'noOwnedProcesses': not running,
                     'debugPortClosed': closed, 'temporaryDataRemoved': not Path(record['fixtureDirectory']).exists()})
checks['allFixturesDisposed'] = bool(fixtures) and all(all(item[key] for key in ('noOwnedProcesses', 'debugPortClosed', 'temporaryDataRemoved')) for item in fixtures)
for suite in ['window-verified', 'packaged', 'installed-verified']:
    checks[suite + 'Passed'] = json.loads((evidence / suite / 'result.json').read_text())['result'] == 'passed'
wire = json.loads((evidence / 'claude-wire.json').read_text())
checks['realCLIWireExact'] = all(row['exitCode'] == 0 and row['requests'] and all(value['effort'] == row['requested'] for value in row['requests']) for row in wire['results'])
checks['cliFixtureDisposed'] = wire['temporaryHomeRemoved'] and wire['loopbackServerClosed']
report = root / 'docs/reports/2026-11-25-deepseek-effort.md'
links = [target for target in re.findall(r'\]\(([^)]+)\)', report.read_text()) if '://' not in target]
checks['reportLinksExist'] = all(target.endswith('delivery-review.json') or (report.parent / target.split('#')[0]).exists() for target in links)
result = {'build': built['build'], 'checks': checks, 'fixtures': fixtures, 'changedSources': changed, 'passed': all(checks.values())}
(evidence / 'delivery-review.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
print(json.dumps(result, ensure_ascii=False))
raise SystemExit(0 if result['passed'] else 1)
