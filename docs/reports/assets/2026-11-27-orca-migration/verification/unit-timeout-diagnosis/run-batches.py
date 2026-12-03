import json
import pathlib
import subprocess
import sys

root = '/private/tmp/dravion-orca-check.Wppafb'
evidence = pathlib.Path('/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-27-orca-migration/verification/unit-timeout-diagnosis')
results = []
for number, start, end in [(2,20,40),(3,40,60),(4,60,80),(5,80,100),(6,100,113)]:
    name = f'baseline-batch-{number:02d}'
    command = [sys.executable, '/private/tmp/dravion-orca-test-diagnose.py',
               '--root', root, '--name', name, '--wrapper-only',
               '--selected', '/private/tmp/dravion-orca-selected-tests.json',
               '--start', str(start), '--end', str(end)]
    result = subprocess.run(command, capture_output=True, text=True, check=False)
    meta_path = evidence / (name + '.json')
    if result.returncode != 0 or not meta_path.exists():
        print(result.stdout, result.stderr, flush=True)
        raise SystemExit(result.returncode or 1)
    meta = json.loads(meta_path.read_text())
    entry = {key: meta[key] for key in ['name','exit_code','timed_out','elapsed_seconds']}
    log = (evidence / (name + '.txt')).read_text()
    entry['summary'] = [line.strip() for line in log.splitlines() if any(word in line for word in ['Test Files', 'Tests ', 'Duration ', 'FAIL ', 'Error:'])]
    results.append(entry)
    print(json.dumps(entry), flush=True)
    (evidence / 'batch-results-02-to-06.json').write_text(json.dumps(results, indent=2) + '\n')
