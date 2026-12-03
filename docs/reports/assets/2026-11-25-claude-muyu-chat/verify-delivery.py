"""Read-only delivery checks for the Claude chat presentation."""
import argparse
import hashlib
import json
from pathlib import Path
import plistlib
import re
import socket
import subprocess

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--root', type=Path, required=True)
args = parser.parse_args()
root, evidence = args.root.resolve(), Path(__file__).resolve().parent
read = lambda path: json.loads(path.read_text())
sha = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
processes = subprocess.run(['ps', '-axo', 'pid=,command='], capture_output=True, text=True,
                           errors='replace', check=True, timeout=10).stdout
pids = {int(line.strip().split(None, 1)[0]) for line in processes.splitlines() if line.strip()}
fixtures = []
for path in sorted(evidence.glob('*/fixture-cleanup.json')):
    record = read(path)
    with socket.socket() as connection:
        connection.settimeout(.5)
        closed = connection.connect_ex(('127.0.0.1', record['debuggingPort'])) != 0
    fixtures.append({'suite': path.parent.name, 'passed': record['pid'] not in pids and closed
                     and not Path(record['fixtureDirectory']).exists() and record['fixtureRemoved']
                     and record['businessDataRemoved'] and all(pid not in pids for pid in record['ownedTerminalPIDs'])})
build, install = read(evidence / 'package/build.json'), read(evidence / 'installation.json')
app = Path(install['installedPath'])
info = plistlib.loads((app / 'Contents/Info.plist').read_bytes())
sources = read(evidence / 'package/source-after-build.json')
changed = [name for name, digest in sources['files'].items() if not (root / name).is_file() or sha(root / name) != digest]
signature = subprocess.run(['codesign', '--verify', '--deep', '--strict', str(app)], capture_output=True, text=True, timeout=45)
diff = subprocess.run(['git', 'diff', '--check'], cwd=root, capture_output=True, text=True, timeout=30)
(evidence / 'signature.log').write_text(signature.stdout + signature.stderr)
(evidence / 'diff-check.log').write_text(diff.stdout + diff.stderr)
checks = {
    'installedBuildMatches': info['CFBundleVersion'] == install['build'],
    'archiveMatches': sha(app / 'Contents/Resources/app.asar') == build['appArchiveSHA256'] == install['appArchiveSHA256'],
    'nativeMatches': sha(app / 'Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost') == install['nativeHostSHA256'],
    'sameSourcesAsVerifiedCandidate': install['sourceInputSHA256'] == build['sourceInputSHA256'],
    'signatureValid': signature.returncode == 0,
    'installationVerified': install['status'] == 'passed' and install['phase'] == 'verified',
    'businessDataPreserved': all(install['preserved'].values()),
    'noActiveCallsInterrupted': install['before']['activeOrUnconfirmed'] == 0,
    'buildSourcesUnchanged': not changed,
    'fixturesCleaned': bool(fixtures) and all(item['passed'] for item in fixtures),
    'measuredPropertiesMatch': read(evidence / 'metric-comparison.json')['passed'],
    'packageSuitesPassed': all(read(evidence / (name + '.json'))['exitCode'] == 0 for name in ['packaged-claude', 'packaged-composer', 'packaged-markdown', 'installed-claude']),
    'privateReferenceRemoved': not Path('/tmp/dravion-muyu-claude-reference').exists(),
    'gitDiffCheck': diff.returncode == 0,
}
report = root / 'docs/reports/2026-11-25-claude-muyu-chat.md'
milestone = root / 'docs/milestones/U-universal-desktop.md'
anchor = '<a id="claude-muyu-chat-20261125"></a>'
text = milestone.read_text()
checks['milestonePresent'] = anchor in text
documents = [(report, report.read_text()), (milestone, text.split(anchor)[1].split('<a id=')[0])]
(evidence / 'delivery-review.json').write_text(json.dumps({'status': 'checking'}) + '\n')
links = []
for document, content in documents:
    for target in re.findall(r'!?\[[^\]]*\]\(([^)]+)\)', content):
        if target.startswith(('https://', 'http://')):
            continue
        filename, _, fragment = target.partition('#')
        path = (document.parent / filename).resolve()
        valid = path.is_file() and (not fragment or f'id="{fragment}"' in path.read_text())
        links.append({'document': str(document.relative_to(root)), 'target': target, 'passed': valid})
checks['linksValid'] = bool(links) and all(item['passed'] for item in links)
result = {'checks': checks, 'fixtures': fixtures, 'changedSources': changed, 'links': links, 'passed': all(checks.values())}
(evidence / 'delivery-review.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'build': install['build'], 'checks': checks, 'passed': result['passed']}, ensure_ascii=False))
raise SystemExit(0 if result['passed'] else 1)
