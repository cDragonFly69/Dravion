from pathlib import Path
import os
import shutil
import subprocess
import tempfile

root = Path(__file__).resolve().parents[4]
evidence = Path(__file__).resolve().parent
fixture = root / 'tests/e2e/network-routing-repro.spec.ts'
if fixture.exists():
    raise SystemExit(f'Refusing to overwrite {fixture}')
output = Path(tempfile.mkdtemp(prefix='tavro-network-routing-e2e-'))
env = dict(os.environ, TAVRO_BACKGROUND_LAUNCH='1', SKIP_BUILD='1')
try:
    shutil.copyfile(evidence / 'network-routing-repro.spec.ts.txt', fixture)
    result = subprocess.run([
        'timeout', '120', 'pnpm', 'exec', 'playwright', 'test',
        '--config', 'tests/playwright.config.ts', '--project=electron-headless',
        str(fixture), '--workers=1', '--output', str(output)
    ], cwd=root, env=env, check=False)
    raise SystemExit(result.returncode)
finally:
    fixture.unlink(missing_ok=True)
    shutil.rmtree(output)
