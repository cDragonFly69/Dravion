"""Prepare an isolated, inert native QA app. Quit it through its UI after validation."""
import json
import os
from pathlib import Path
import plistlib
import signal
import subprocess
import sys

root = Path(__file__).resolve().parents[4]
work = Path('/tmp/dravion-image-overlay-20261110')
app = work/'DravionImageOverlayQA.app'
mode = sys.argv[1]
appearance = sys.argv[2] if len(sys.argv) > 2 else 'light'
data = work/('data-'+appearance)
env = dict(os.environ, DEVELOPER_DIR='/Applications/Xcode.app/Contents/Developer',
           RELAY_DATA_DIR=str(data), RELAY_UI_ARTIFACT_PREVIEW='1', RELAY_UI_APPEARANCE=appearance,
           RELAY_UI_COMPACT='1' if appearance == 'dark' else '0')
if mode == 'prepare':
    assert not app.exists(), 'Inspect the previous QA copy first.'
    subprocess.run(['ditto', str(root/'platforms/desktop/release/Dravion.app'), str(app)], check=True)
    info = app/'Contents/Info.plist'
    value = plistlib.loads(info.read_bytes()); value['CFBundleIdentifier'] = 'ai.dravion.imageoverlay.qa'
    info.write_bytes(plistlib.dumps(value))
    subprocess.run(['codesign', '--force', '--deep', '--sign', '-', str(app)], check=True, capture_output=True)
elif mode == 'seed':
    assert not data.exists(), 'Do not overwrite existing QA data.'
    with (work/('seed-'+appearance+'.log')).open('w') as output:
        process = subprocess.Popen(['swift', 'test', '--skip-build', '--filter', 'writesTheWorkbenchFixture'],
            cwd=root/'platforms/desktop', env=dict(env, DRAVION_UI_FIXTURE_DIR=str(data)),
            stdout=output, stderr=subprocess.STDOUT, start_new_session=True)
        try: code = process.wait(timeout=60)
        except subprocess.TimeoutExpired:
            os.killpg(process.pid, signal.SIGKILL); process.wait(); raise
    raise SystemExit(code)
elif mode == 'launch':
    assert data.exists(), 'Seed isolated data first.'
    with (work/('qa-'+appearance+'.log')).open('w') as output:
        process = subprocess.Popen([str(app/'Contents/MacOS/Relay'), '--ui-test'], env=env,
            stdout=output, stderr=subprocess.STDOUT, start_new_session=True)
    print(json.dumps({'pid': process.pid, 'data': str(data)}))
else:
    raise SystemExit('Unknown QA mode')
