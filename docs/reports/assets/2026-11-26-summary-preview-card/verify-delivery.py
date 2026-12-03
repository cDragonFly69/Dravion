"""Read-only installed-bundle and owned-fixture audit for this delivery."""
from pathlib import Path
import argparse
import hashlib
import json
import plistlib
import shlex
import subprocess


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args()
root = args.root.resolve()
evidence = Path(__file__).resolve().parent
package = json.loads((evidence / 'package/build.json').read_text())
installation = json.loads((evidence / 'installation.json').read_text())
source = json.loads((evidence / 'package/source-delivery.json').read_text())
app = Path(installation['installedPath'])
main = str(app / 'Contents/MacOS/Dravion')
native = str(app / 'Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost')
rows = subprocess.run(['ps', '-axo', 'pid=,command='], capture_output=True, text=True,
                      errors='replace', check=True, timeout=15).stdout.splitlines()
processes = {int(parts[0]): parts[1] for row in rows
             if len(parts := row.strip().split(None, 1)) == 2}
cleanups = []
for path in sorted(evidence.rglob('fixture-cleanup.json')):
    item = json.loads(path.read_text())
    fixture = item['fixtureDirectory']
    port = item['debuggingPort']
    listener = subprocess.run(['lsof', '-nP', f'-iTCP:{port}', '-sTCP:LISTEN', '-Fp'],
                              capture_output=True, text=True, timeout=15)
    if listener.returncode not in (0, 1) or listener.stderr.strip():
        raise RuntimeError('Cannot inspect fixture debugging port: ' + str(port))
    cleanups.append({
        'record': str(path.relative_to(root)),
        'fixtureRemoved': not Path(fixture).exists(),
        'mainProcessExited': item['pid'] not in processes,
        'ownedTerminalProcessesExited': all(pid not in processes for pid in item.get('ownedTerminalPIDs', [])),
        'debuggingPortClosed': listener.returncode == 1,
        'noProcessReferencesFixture': not any(fixture in command for command in processes.values()),
    })
identity = {
    'build': plistlib.loads((app / 'Contents/Info.plist').read_bytes())['CFBundleVersion'],
    'appArchiveSHA256': hashlib.sha256((app / 'Contents/Resources/app.asar').read_bytes()).hexdigest(),
    'nativeHostSHA256': hashlib.sha256(Path(native).read_bytes()).hexdigest(),
}
signature = subprocess.run(['codesign', '--verify', '--deep', '--strict', str(app)],
                           capture_output=True, text=True, timeout=45)
owned = {pid: command for pid, command in processes.items() if command.startswith(str(app) + '/')}
debug_markers = [
    {'pid': pid, 'markers': [token for token in shlex.split(command)
                             if any(marker in token for marker in ('--remote-debugging', '--inspect', '--fixture'))]}
    for pid, command in owned.items()
    if any(marker in command for marker in ('--remote-debugging', '--inspect', '--fixture'))
]
changed_sources = [name for name, expected in source['files'].items()
                   if not (root / name).is_file() or hashlib.sha256((root / name).read_bytes()).hexdigest() != expected]
checks = {
    'installedMatchesVerifiedPackage': all(identity[key] == package[key] for key in identity),
    'strictSignatureVerified': signature.returncode == 0,
    'sourceInputsStillMatchPackage': source['combined'] == package['sourceInputSHA256'] and not changed_sources,
    'installationDataPreserved': all(installation['preserved'].values()),
    'installedMainRunning': main in owned.values(),
    'installedNativeHostRunning': any(command == native or command.startswith(native + ' ') for command in owned.values()),
    'normalAppHasNoDebugOrFixtureArguments': not debug_markers,
    'allRecordedFixturesCleaned': bool(cleanups) and all(all(value for key, value in item.items() if key != 'record') for item in cleanups),
    'extraCandidateCopyRemoved': not Path(installation['candidatePath']).exists(),
    'oldApplicationBackupPreserved': Path(installation['backupPath']).is_dir(),
}
record = {'status': 'passed' if all(checks.values()) else 'failed', 'checks': checks,
          'identity': identity, 'sourceInputCount': len(source['files']),
          'changedSources': changed_sources, 'debugMarkers': debug_markers, 'fixtureCleanup': cleanups}
with args.output.open('x') as output:
    output.write(json.dumps(record, ensure_ascii=False, indent=2) + '\n')
print(json.dumps(record, ensure_ascii=False, indent=2))
raise SystemExit(0 if record['status'] == 'passed' else 1)
