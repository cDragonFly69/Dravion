"""Read-only installation, fixture-cleanup and delivery-link verification."""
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
args = parser.parse_args()
root, evidence = args.root.resolve(), args.evidence.resolve()
stamp = datetime.now(timezone.utc).isoformat()
processes = subprocess.run(['ps', '-axo', 'pid=,command='], check=True,
                           capture_output=True, text=True, errors='replace', timeout=10).stdout
rows = [row.strip().split(None, 1) for row in processes.splitlines() if row.strip()]
running = {int(row[0]): row[1] for row in rows if len(row) == 2}
fixtures = []
for path in sorted(evidence.glob('*/fixture-cleanup.json')):
    value = read(path)
    checks = {
        'processExited': value['pid'] not in running,
        'debuggingPortClosed': port_closed(value['debuggingPort']),
        'fixtureRemoved': not Path(value['fixtureDirectory']).exists(),
        'runnerConfirmedCleanup': value['fixtureRemoved'] and value['businessDataRemoved'],
        'ownedTerminalsExited': all(pid not in running for pid in value['ownedTerminalPIDs']),
    }
    fixtures.append({'suite': path.parent.name, 'pid': value['pid'],
                     'debuggingPort': value['debuggingPort'], 'checks': checks,
                     'passed': all(checks.values())})
services = []
for pattern in ('*/translation-models-cleanup.json', '*/cleanup.json'):
    for path in sorted(evidence.glob(pattern)):
        value = read(path)
        checks = {'portClosed': port_closed(value['port']),
                  'runnerConfirmedServerClosed': value['serverClosed']}
        if 'nativeClosed' in value:
            checks.update(runnerConfirmedNativeClosed=value['nativeClosed'],
                          runnerConfirmedDirectoryRemoved=value['directoryRemoved'])
        services.append({'suite': path.parent.name, 'port': value['port'],
                         'checks': checks, 'passed': all(checks.values())})
protocol_processes = [pid for pid, command in running.items()
                      if 'DravionDesktopHost' in command and 'dravion-translation-models-' in command]
cleanup = {'checkedAtUTC': stamp, 'fixtureSuites': fixtures, 'services': services,
           'remainingProtocolFixturePIDs': protocol_processes,
           'passed': bool(fixtures and services) and not protocol_processes
                     and all(item['passed'] for item in fixtures + services)}
write(evidence / 'cleanup-verification.json', cleanup)

build, installed = read(evidence / 'package/build.json'), read(evidence / 'installation.json')
app = Path(installed['installedPath'])
info = plistlib.loads((app / 'Contents/Info.plist').read_bytes())
native = app / 'Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost'
app_commands = [command for command in running.values() if command.startswith(str(app) + '/')]
source = read(evidence / 'package/source-before-build.json')
changed = [name for name, digest in source['files'].items()
           if not (root / name).is_file() or sha(root / name) != digest]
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
    'installationVerified': installed['status'] == 'passed' and installed['phase'] == 'verified',
    'allDataPreserved': bool(installed['preserved']) and all(installed['preserved'].values()),
    'candidateRemoved': not Path(installed['candidatePath']).exists(),
    'backupExists': Path(installed['backupPath']).is_dir(),
    'mainProcessRunning': str(app / 'Contents/MacOS/Dravion') in app_commands,
    'nativeHostRunning': any(command == str(native) or command.startswith(str(native) + ' ')
                             for command in app_commands),
    'noDebugArguments': not any('--remote-debugging' in command or '--inspect' in command or '--fixture' in command
                               for command in app_commands),
    'sourceInputsUnchanged': not changed,
    'packageGatesPassed': len(read(evidence / 'package-gates.json')) == 5
                          and all(item['exitCode'] == 0 for item in read(evidence / 'package-gates.json')),
    'cleanupVerified': cleanup['passed'],
    'gitDiffCheck': diff.returncode == 0,
}
# Create the review target before validating report links to this receipt.
review_path = evidence / 'delivery-review.json'
write(review_path, {'status': 'checking'})
report = root / 'docs/reports/2026-11-25-translation-models.md'
milestone = root / 'docs/milestones/U-universal-desktop.md'
anchor = '<a id="translation-models-20261125"></a>'
milestone_text = milestone.read_text()
checks['milestoneAnchorPresent'] = anchor in milestone_text
documents = [(report, report.read_text()),
             (milestone, milestone_text.split('<a id="quota-sync-persistence-20261125"></a>')[0])]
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
          'changedBuildInputs': changed, 'reportLinks': links,
          'formalWindowObservation': read(evidence / 'installed-observation.json'),
          'passed': all(checks.values())}
write(review_path, review)
print(json.dumps({'cleanupPassed': cleanup['passed'], 'fixtures': len(fixtures), 'services': len(services),
                  'installedBuild': review['installedBuild'], 'checks': checks,
                  'formalWindowObservation': review['formalWindowObservation']['status'],
                  'passed': review['passed']}, ensure_ascii=False))
raise SystemExit(0 if review['passed'] else 1)
