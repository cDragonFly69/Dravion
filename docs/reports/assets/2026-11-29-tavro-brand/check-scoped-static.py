"""Check only this task's source paths, in bounded batches without falling back to the entire repo."""
import json
from pathlib import Path
import subprocess

root = Path.cwd()
work = root / '.dravion/tavro-brand'
evidence = Path(__file__).resolve().parent / 'verification/scoped-static'
evidence.mkdir(parents=True, exist_ok=True)
names = sorted(set(json.loads((work / 'source-files.json').read_text()) + json.loads((work / 'manual-files.json').read_text())))
code_ext = {'.ts', '.tsx', '.js', '.jsx', '.cjs', '.mjs'}
format_ext = code_ext | {'.json', '.md', '.yaml', '.yml', '.css', '.html'}
generated = {'src/cli/skills/bundled-skill-guides.ts'}
rows = []
for name, tool, flags, extensions in [
    ('format', 'oxfmt', ['--check', '--no-error-on-unmatched-pattern'], format_ext),
    ('lint', 'oxlint', ['--no-error-on-unmatched-pattern'], code_ext)
]:
    files = [f for f in names if Path(f).suffix in extensions and f not in generated]
    for index, offset in enumerate(range(0, len(files), 100), 1):
        selected = files[offset:offset+100]
        command = ['pnpm', 'exec', tool, *flags, *selected]
        result = subprocess.run(command, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=60)
        (evidence / f'{name}-{index}.txt').write_text(result.stdout)
        rows.append({'name': f'{name}-{index}', 'files': selected, 'exitCode': result.returncode})
summary = {'passed': all(row['exitCode'] == 0 for row in rows), 'records': rows, 'generatedGuidesCheckedSeparately': sorted(generated)}
(evidence / 'result.json').write_text(json.dumps(summary, indent=2)+'\n')
print(json.dumps({'passed': summary['passed'], 'batches': len(rows), 'failed': [row['name'] for row in rows if row['exitCode']]}))
raise SystemExit(0 if summary['passed'] else 1)
