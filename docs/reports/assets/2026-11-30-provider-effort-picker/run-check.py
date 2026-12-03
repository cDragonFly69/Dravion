from pathlib import Path
import runpy
import tempfile

evidence = Path(__file__).resolve().parent
runner = runpy.run_path(str(evidence.parent / '2026-11-28-bots-workbuddy/verify-command.py'))
runner['main'].__globals__['EVIDENCE'] = evidence / 'verification'
with tempfile.TemporaryDirectory(prefix='tavro-build-check-', dir='/private/tmp') as profile:
    runner['main'].__globals__['ENVIRONMENT'].update({
        'TAVRO_USER_DATA_PATH': profile,
        'TAVRO_BACKGROUND_LAUNCH': '1',
    })
    raise SystemExit(runner['main']())
