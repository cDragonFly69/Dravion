"""Reuse the desktop delivery checks for a specified report, build and retained fixture evidence."""
import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import plistlib
import re
import socket
import subprocess


def read(path):
    return json.loads(path.read_text())


def write(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def port_closed(port):
    with socket.socket() as connection:
        connection.settimeout(0.5)
        return connection.connect_ex(('127.0.0.1', port)) != 0


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--evidence', type=Path, required=True)
parser.add_argument('--build-directory', default='package-final')
parser.add_argument('--milestone-anchor', required=True)
args = parser.parse_args()
root, evidence = args.root.resolve(), args.evidence.resolve()
stamp = datetime.now(timezone.utc).isoformat()
output = subprocess.run(['ps', '-axo', 'pid=,command='], check=True, capture_output=True,
                        text=True, errors='replace', timeout=10).stdout
rows = [row.strip().split(None, 1) for row in output.splitlines() if row.strip()]
running = {int(row[0]): row[1] for row in rows if len(row) == 2}
fixtures = []
for path in sorted(evidence.glob('*/fixture-cleanup.json')):
    value = read(path)
    checks = {'processExited': value['pid'] not in running,
              'debuggingPortClosed': port_closed(value['debuggingPort']),
              'fixtureRemoved': not Path(value['fixtureDirectory']).exists(),
              'runnerConfirmedCleanup': value['fixtureRemoved'] and value['businessDataRemoved'],
              'ownedTerminalsExited': all(pid not in running for pid in value['ownedTerminalPIDs'])}
    fixtures.append({'suite': path.parent.name, 'checks': checks, 'passed': all(checks.values())})
cleanup = {'checkedAtUTC': stamp, 'fixtureSuites': fixtures,
           'passed': bool(fixtures) and all(item['passed'] for item in fixtures)}
write(evidence / 'cleanup-verification.json', cleanup)

build = read(evidence / args.build_directory / 'build.json')
installed = read(evidence / 'installation.json')
app = Path(installed['installedPath'])
info = plistlib.loads((app / 'Contents/Info.plist').read_bytes())
native = app / 'Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost'
commands = [command for command in running.values() if command.startswith(str(app) + '/')]
source = read(evidence / args.build_directory / 'source-before-build.json')
subprocess.run(['python3', str(root / 'scripts/desktop-source-fingerprint.py'), '--root', str(root),
                '--output', str(evidence / 'source-at-delivery.json')], check=True, capture_output=True, timeout=30)
current = read(evidence / 'source-at-delivery.json')
changed = sorted(name for name in source['files'].keys() | current['files'].keys()
                 if source['files'].get(name) != current['files'].get(name))
signature = subprocess.run(['codesign', '--verify', '--deep', '--strict', str(app)],
                           capture_output=True, text=True, timeout=45)
diff = subprocess.run(['git', 'diff', '--check'], cwd=root, capture_output=True, text=True, timeout=30)
(evidence / 'installed-signature.log').write_text(signature.stdout + signature.stderr)
(evidence / 'diff-check.log').write_text(diff.stdout + diff.stderr)
checks = {
    'installedBuildMatches': info['CFBundleVersion'] == build['build'],
    'asarMatches': sha(app / 'Contents/Resources/app.asar') == build['appArchiveSHA256'],
    'nativeHostMatches': sha(native) == build['nativeHostSHA256'],
    'strictSignatureVerified': signature.returncode == 0,
    'usageLicensePackaged': (app / 'Contents/Resources/dravion/licenses/CC-Switch-Usage-MIT').read_bytes()
                            == (root / 'third_party/cc-switch-usage/LICENSE').read_bytes(),
    'installationVerified': installed['status'] == 'passed' and installed['phase'] == 'verified',
    'allDataPreserved': bool(installed['preserved']) and all(installed['preserved'].values()),
    'candidateRemoved': not Path(installed['candidatePath']).exists(),
    'backupExists': Path(installed['backupPath']).is_dir(),
    'mainProcessRunning': str(app / 'Contents/MacOS/Dravion') in commands,
    'nativeHostRunning': any(command == str(native) or command.startswith(str(native) + ' ') for command in commands),
    'noDebugArguments': not any('--remote-debugging' in command or '--inspect' in command or '--fixture' in command for command in commands),
    'sourceInputsUnchanged': not changed,
    'packageGatesPassed': len(read(evidence / 'package-gates.json')) == 4
                         and all(item['exitCode'] == 0 for item in read(evidence / 'package-gates.json')),
    'cleanupVerified': cleanup['passed'], 'gitDiffCheck': diff.returncode == 0,
}
review_path = evidence / 'delivery-review.json'
write(review_path, {'status': 'checking'})
report = root / 'docs/reports' / (evidence.name + '.md')
milestone = root / 'docs/milestones/U-universal-desktop.md'
anchor = '<a id="' + args.milestone_anchor + '"></a>'
milestone_text = milestone.read_text()
checks['milestoneAnchorPresent'] = anchor in milestone_text
section = milestone_text.split(anchor, 1)[1].split('<a id=', 1)[0] if anchor in milestone_text else ''
documents = [(report, report.read_text()), (milestone, section)]
links = []
for document, content in documents:
    for target in re.findall(r'!?\[[^\]]*\]\(([^)]+)\)', content):
        if target.startswith(('https://', 'http://')):
            continue
        filename, separator, fragment = target.partition('#')
        path = (document.parent / filename).resolve()
        passed = path.is_file()
        if passed and separator:
            passed = f'id="{fragment}"' in path.read_text()
        links.append({'document': str(document.relative_to(root)), 'target': target, 'passed': passed})
checks['reportLinksValid'] = bool(links) and all(item['passed'] for item in links)
checks['noTrailingWhitespace'] = all(line.rstrip() == line for _, content in documents for line in content.splitlines())
review = {'checkedAtUTC': stamp, 'installedBuild': info['CFBundleVersion'], 'checks': checks,
          'changedBuildInputs': changed, 'reportLinks': links, 'passed': all(checks.values())}
write(review_path, review)
print(json.dumps({'installedBuild': review['installedBuild'], 'checks': checks, 'passed': review['passed']}, ensure_ascii=False))
raise SystemExit(0 if review['passed'] else 1)
