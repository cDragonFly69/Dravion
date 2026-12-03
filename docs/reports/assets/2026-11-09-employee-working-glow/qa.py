"""Isolated native-window fixtures. Quit each QA app through its UI before another launch."""
import json
import os
from pathlib import Path
import plistlib
import signal
import subprocess
import sys

root = Path(__file__).resolve().parents[4]
work = Path('/tmp/dravion-two-task-final-20261109')
app = work/'DravionContinuationQA.app'
mode = sys.argv[1]
appearance = sys.argv[2] if len(sys.argv) > 2 else 'light'
data = work/('qa-data-'+appearance)
env = dict(os.environ, DEVELOPER_DIR='/Applications/Xcode.app/Contents/Developer',
           RELAY_DATA_DIR=str(data), RELAY_UI_APPEARANCE=appearance, RELAY_UI_TURN_PRESENTATION='1')
if mode == 'prepare':
    assert not app.exists(), 'QA app already exists; do not overwrite a running instance.'
    subprocess.run(['ditto', str(root/'platforms/desktop/release/Dravion.app'), str(app)], check=True)
    info = app/'Contents/Info.plist'
    value = plistlib.loads(info.read_bytes()); value['CFBundleIdentifier'] = 'ai.dravion.continuation.qa'
    info.write_bytes(plistlib.dumps(value))
    subprocess.run(['codesign','--force','--deep','--sign','-',str(app)],check=True,capture_output=True)
elif mode == 'seed':
    assert not data.exists(), 'Fixture exists; use a different appearance label.'
    with (work/('seed-'+appearance+'.log')).open('w') as output:
        process = subprocess.Popen(['swift','test','--skip-build','--filter','writesTheWorkbenchFixture'],
            cwd=root/'platforms/desktop', env=dict(env, DRAVION_UI_FIXTURE_DIR=str(data)),
            stdout=output,stderr=subprocess.STDOUT,start_new_session=True)
        try: code=process.wait(timeout=60)
        except subprocess.TimeoutExpired:
            os.killpg(process.pid,signal.SIGKILL);process.wait();raise
    raise SystemExit(code)
elif mode == 'launch':
    assert data.exists(), 'Seed isolated data first.'
    with (work/('qa-'+appearance+'.log')).open('w') as output:
        process=subprocess.Popen([str(app/'Contents/MacOS/Relay'),'--ui-test'],env=env,
            stdout=output,stderr=subprocess.STDOUT,start_new_session=True)
    print(json.dumps({'pid':process.pid,'data':str(data)}))
elif mode == 'finish':
    images=list(data.rglob('activity-preview.png'))
    assert len(images)==1,images
    (images[0].parent/'.turn-presentation-release').touch(exist_ok=False)
elif mode == 'render':
    destination=root/'docs/reports/assets/2026-11-09-employee-working-glow'
    subprocess.run([str(app/'Contents/MacOS/Relay'),'--ui-test','--render-fixture'],
        env=dict(env,RELAY_RENDER_DIR=str(destination),RELAY_RENDER_WORKING_AVATARS='1'),
        check=True,timeout=30,capture_output=True)
else:
    raise SystemExit('Unknown mode')
