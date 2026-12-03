"""Probe provider overrides using the installed CLI and an isolated, unauthenticated home."""
import json
import os
from pathlib import Path
import queue
import subprocess
import tempfile
import threading
import time

evidence = Path(__file__).resolve().parent
result = {'realModelRequests': 0, 'events': []}

with tempfile.TemporaryDirectory(prefix='dravion-provider-probe-') as temporary:
    home = Path(temporary)
    (home / 'config.toml').write_text('model = "probe-model"\nmodel_provider = "probe_a"\n'
        + ''.join(f'[model_providers.{name}]\nname="{name}"\nbase_url="http://127.0.0.1:9/v1"\nwire_api="responses"\nrequest_max_retries=0\nstream_max_retries=0\nstream_idle_timeout_ms=1000\n' for name in ['probe_a', 'probe_b']))
    env = {'HOME': temporary, 'CODEX_HOME': temporary, 'PATH': '/opt/homebrew/bin:/usr/bin:/bin', 'RUST_LOG': 'off'}
    process = subprocess.Popen(['/opt/homebrew/bin/codex', 'app-server'], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, env=env, cwd=temporary)
    output = queue.Queue()
    def read():
        for line in process.stdout:
            output.put(json.loads(line))
    threading.Thread(target=read, daemon=True).start()
    counter = 0
    def rpc(method, params):
        global counter
        counter += 1
        process.stdin.write(json.dumps({'id': counter, 'method': method, 'params': params}) + '\n')
        process.stdin.flush()
        until = time.monotonic() + 15
        while time.monotonic() < until:
            frame = output.get(timeout=max(.1, until-time.monotonic()))
            if frame.get('id') == counter:
                if 'error' in frame:
                    return {'error': frame['error']}
                return frame['result']
        raise TimeoutError(method)
    try:
        rpc('initialize', {'clientInfo': {'name':'dravion-probe','version':'1'}, 'capabilities': {'experimentalApi': True}})
        started = rpc('thread/start', {'cwd': temporary, 'modelProvider': 'probe_a', 'model': 'probe-model'})
        thread = started['thread']['id']
        result['events'].append({'startProvider': started.get('modelProvider')})
        turn = rpc('turn/start', {'threadId': thread, 'input': [{'type': 'text', 'text': 'Local routing test', 'text_elements': []}]})
        result['events'].append({'turn': turn})
        deadline = time.monotonic() + 10
        while time.monotonic() < deadline:
            try:
                event = output.get(timeout=max(.1, deadline-time.monotonic()))
            except queue.Empty:
                break
            if event.get('method') == 'turn/completed':
                result['events'].append({'turnStatus': event['params']['turn']['status']})
                break
        rpc('thread/unsubscribe', {'threadId': thread})
        resumed = rpc('thread/resume', {'threadId': thread, 'modelProvider': 'probe_b', 'model': 'different-model', 'excludeTurns': True})
        result['events'].append({'resumeProvider': resumed.get('modelProvider'), 'model': resumed.get('model'), 'error': resumed.get('error')})
        result['sameThread'] = resumed.get('thread', {}).get('id') == thread
        forked = rpc('thread/fork', {'threadId': thread, 'modelProvider': 'probe_b', 'model': 'different-model', 'excludeTurns': True})
        result['events'].append({'forkProvider': forked.get('modelProvider'), 'model': forked.get('model'), 'error': forked.get('error')})
    finally:
        process.terminate()
        try:
            process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()
        (evidence / 'codex-provider-probe.json').write_text(json.dumps(result, indent=2) + '\n')
        print(json.dumps(result))
