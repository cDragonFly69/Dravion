#!/usr/bin/env python3
"""Read-only final audit; write only new evidence, without regenerating build caches."""
import hashlib
import importlib.util
import json
from pathlib import Path
import plistlib
import subprocess
import sys
from datetime import datetime, timezone

sys.dont_write_bytecode = True
EVIDENCE = Path(__file__).resolve().parents[1]
ROOT = EVIDENCE.parents[3]
APP = Path('/Applications/Dravion.app')
NATIVE = APP / 'Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost'


def read(relative):
    return json.loads((EVIDENCE / relative).read_text())


def module(name, file):
    spec = importlib.util.spec_from_file_location(name, ROOT / 'scripts' / file)
    result = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def main():
    if len(sys.argv) != 2:
        raise SystemExit('Usage: verify-final-state.py NEW_OUTPUT_JSON')
    output = Path(sys.argv[1]).resolve()
    source_output = output.with_name(output.stem + '-sources.json')
    if output.exists() or source_output.exists():
        raise SystemExit('Refusing to replace existing evidence')
    build = read('package-final-v2/build.json')
    installed = read('package-final-v2/install.json')
    old = read('cleanup/old-apps-final-preview.json')
    cleanup = read('cleanup/build-artifacts-removed.json')
    previous = read('cleanup/final-state.json')
    info = plistlib.loads((APP / 'Contents/Info.plist').read_bytes())
    signature = subprocess.run(['codesign', '--verify', '--deep', '--strict', str(APP)],
                               capture_output=True, text=True, timeout=45)
    subprocess.run([sys.executable, '-B', str(ROOT / 'scripts/desktop-source-fingerprint.py'),
                    '--root', str(ROOT), '--output', str(source_output)],
                   check=True, capture_output=True, text=True, timeout=45)
    sources = json.loads(source_output.read_text())
    audit = module('desktop_state_audit', 'desktop-state-audit.py').snapshot(
        Path.home() / 'Library/Application Support/RelayNative')
    artifacts = module('clean_build_artifacts', 'clean-build-artifacts.py')
    remaining = [name for name in artifacts.ARTIFACTS
                 if (ROOT / name).exists() or (ROOT / name).is_symlink()]
    process_output = subprocess.run(['ps', '-axo', 'pid=,ppid=,command='], check=True,
                                    capture_output=True, text=True, errors='replace', timeout=10).stdout
    processes = [line.strip().split(None, 2) for line in process_output.splitlines()]
    app_processes = [row for row in processes if len(row) == 3 and row[2].startswith(str(APP) + '/')]
    debug = [int(row[0]) for row in processes if len(row) == 3
             and (row[2].startswith(str(APP) + '/')
                  or row[2].startswith(str(ROOT / 'apps/desktop-client/release') + '/'))
             and any(flag in row[2] for flag in ['--remote-debugging', '--inspect', '--fixture'])]
    quality = read('model-quality/comparison-final-v2/summary.json')
    runs = [read('model-quality/comparison-final-v2/' + run['evidence']) for run in quality['runs']]
    gui = read('gui-packaged-v2/summary.json')
    gui_cleaned = []
    for result in gui['results']:
        suite = result['suite']
        if suite == 'chat-layout':
            details = read(f'gui-packaged-v2/{suite}/result.json')['cleanup']
            gui_cleaned.append(details['graceful'] and details['removedFixture'] and details['exit']['code'] == 0)
        else:
            details = read(f'gui-packaged-v2/{suite}/fixture-cleanup.json')
            gui_cleaned.append(details['graceful'] and details['fixtureRemoved'] and not details['ownedTerminalPIDs'])
    backups = previous['backupsRetained']
    checks = {
        'newAppIdentityMatchesBuild': info['CFBundleVersion'] == build['build']
            and info['CFBundleIdentifier'] == build['bundleID'],
        'newAppSignatureValid': signature.returncode == 0,
        'newAppMatchesTestedArchive': digest(APP / 'Contents/Resources/app.asar') == build['appArchiveSHA256'],
        'newNativeMatchesTestedBinary': digest(NATIVE) == build['nativeHostSHA256'],
        'sourceMatchesBuild': sources['combined'] == build['sourceInputSHA256']
            and len(sources['files']) == build['sourceInputCount'],
        'oldAppsAbsent': all(not Path(item['path']).exists() for item in old['targets']),
        'extraCandidateAbsent': not Path(installed['candidatePath']).exists(),
        'buildArtifactsAbsent': not remaining,
        'releaseDirectoryEmpty': not any((ROOT / 'apps/desktop-client/release').iterdir()),
        'businessDataPreservedAfterCleanup': audit == installed['after'],
        'backupsRetained': all(Path(path).is_dir() for path in backups),
        'mainProcessRunning': any(row[2] == str(APP / 'Contents/MacOS/Dravion') for row in app_processes),
        'workspaceSystemProcessRunning': any(row[2].startswith(str(NATIVE) + ' ') and '--system' in row[2] for row in app_processes),
        'noOwnedDebugAppProcesses': not debug,
        'qualityPassed': quality['status'] == 'passed' and len(runs) == 4
            and all(run['status'] == 'passed' for run in runs),
        'qualityHostsClosed': all(run['hostClosed'] for run in runs),
        'qualityFixturesRemoved': all(run['fixtureRemoved'] for run in runs),
        'packagedGUICleaned': gui['status'] == 'passed' and len(gui_cleaned) == 7 and all(gui_cleaned),
    }
    result = {
        'status': 'passed' if all(checks.values()) else 'failed',
        'checkedAtUTC': datetime.now(timezone.utc).isoformat(),
        'checks': checks, 'installedApp': str(APP), 'build': build['build'],
        'oldAppsRemoved': len(old['targets']), 'buildArtifactTargetsRemoved': len(cleanup['removed']),
        'buildArtifactAllocatedBytesBeforeCleanup': cleanup['allocatedBytes'],
        'remainingBuildArtifacts': remaining, 'signatureStderr': signature.stderr,
        'debugProcessIDs': debug, 'backupsRetained': backups, 'audit': audit,
        'sourceEvidence': source_output.name,
        'command': [sys.executable, '-B', str(Path(__file__).resolve()), str(output)],
    }
    with output.open('x') as stream:
        json.dump(result, stream, ensure_ascii=False, indent=2)
        stream.write('\n')
    print(json.dumps({'status': result['status'], 'checks': checks, 'output': str(output)}, ensure_ascii=False))
    return 0 if result['status'] == 'passed' else 1


if __name__ == '__main__':
    raise SystemExit(main())
