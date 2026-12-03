"""Verify the installed bundle, retained evidence, and disposal of owned fixtures."""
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
expected = json.loads((evidence / 'installation.json').read_text())
sources = json.loads((evidence / 'package-delivery/source-after-build.json').read_text())
post_build = json.loads((evidence / 'post-build-test-only.json').read_text())
changed = {name: {'builtSHA256': digest, 'currentSHA256': sha_path}
           for name, digest in sources['files'].items()
           if (sha_path := hashlib.sha256((root / name).read_bytes()).hexdigest()) != digest}
info = plistlib.loads((app / 'Contents/Info.plist').read_bytes())
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
checks = {
    'installedBuildMatches': info['CFBundleVersion'] == expected['build'],
    'installedArchiveMatches': sha(app / 'Contents/Resources/app.asar') == expected['appArchiveSHA256'],
    'installedNativeMatches': sha(app / 'Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost') == expected['nativeHostSHA256'],
    'strictSignatureVerified': subprocess.run(['codesign', '--verify', '--deep', '--strict', str(app)], capture_output=True).returncode == 0,
    'onlyReviewedTestChangedAfterBuild': changed == post_build['files'],
}
fixtures = []
for path in sorted(evidence.glob('*/fixture-cleanup.json')):
    record = json.loads(path.read_text())
    pids = [record['pid'], *record.get('ownedTerminalPIDs', [])]
    running = []
    for pid in pids:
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
report = root / 'docs/reports/2026-11-25-translation-toggle.md'
links = [target for target in re.findall(r'\]\(([^)]+)\)', report.read_text()) if '://' not in target]
checks['reportLinksExist'] = all((report.parent / target.split('#')[0]).exists() for target in links)
result = {'build': expected['build'], 'checks': checks, 'fixtures': fixtures, 'passed': all(checks.values())}
(evidence / 'delivery-review.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
print(json.dumps(result, ensure_ascii=False))
raise SystemExit(0 if result['passed'] else 1)
