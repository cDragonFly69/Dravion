"""One authorized synthetic ACP turn in the already-open Doubao test conversation."""
import hashlib
import json
import os
from pathlib import Path
import re
import selectors
import shutil
import subprocess
import tempfile
import time
import uuid

root = Path.cwd()
evidence = root / 'docs/reports/assets/2026-11-28-workbuddy-doubao-integration'
helper = root / 'native/doubao-macos/.build/release/dravion-doubao-bridge'
entry = root / 'out/main/doubao-acp-entry.js'
record = {'test': 'actual Doubao ACP text roundtrip', 'messageCount': 0}
started = time.monotonic()
marker = 'DRAVION_DOUBAO_' + uuid.uuid4().hex[:12].upper()

with tempfile.TemporaryDirectory(prefix='dravion-doubao-live-') as temporary:
    env = {**os.environ, 'DRAVION_DOUBAO_HELPER': str(helper), 'DRAVION_DOUBAO_HOME': temporary,
           'ELECTRON_RUN_AS_NODE': '1', 'ORCA_BACKGROUND_LAUNCH': '1'}
    process = subprocess.Popen([shutil.which('node'), str(entry)], env=env,
                               stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    selector = selectors.DefaultSelector()
    selector.register(process.stdout, selectors.EVENT_READ)
    buffer = b''
    chunks = []
    deadline = time.monotonic() + 55
    def send(value):
        process.stdin.write((json.dumps({'jsonrpc': '2.0', **value}) + '\n').encode())
        process.stdin.flush()
    def request(identifier, method, params):
        global buffer
        send({'id': identifier, 'method': method, 'params': params})
        while time.monotonic() < deadline:
            if b'\n' not in buffer:
                if not selector.select(max(0, deadline - time.monotonic())):
                    raise TimeoutError('ACP deadline')
                data = os.read(process.stdout.fileno(), 65536)
                if not data:
                    raise RuntimeError('ACP transport closed')
                buffer += data
                continue
            line, buffer = buffer.split(b'\n', 1)
            if not line:
                continue
            value = json.loads(line)
            if value.get('method') == 'elicitation/create':
                message = value['params'].get('message', '')
                if not re.search(r'「[^」]*(测试|test|验收|dravion)[^」]*」', message, re.I):
                    send({'id': value['id'], 'result': {'action': 'decline'}})
                    raise RuntimeError('Current conversation is not identified as a test')
                record['bindingConfirmed'] = True
                send({'id': value['id'], 'result': {'action': 'accept', 'content': {'bind': 'bind'}}})
            elif value.get('method') == 'session/update':
                update = value.get('params', {}).get('update', {})
                if update.get('sessionUpdate') == 'agent_message_chunk':
                    chunks.append(update['content'].get('text', ''))
            elif value.get('id') == identifier and 'method' not in value:
                if 'error' in value:
                    raise RuntimeError(json.dumps(value['error'], ensure_ascii=False))
                return value['result']
        raise TimeoutError('ACP deadline')
    try:
        initialized = request(1, 'initialize', {'protocolVersion': 1, 'clientCapabilities': {'elicitation': {'form': {}}}})
        session = request(2, 'session/new', {'cwd': temporary, 'mcpServers': []})
        record['model'] = session['models']['currentModelId']
        record['messageCount'] = 1
        response = request(3, 'session/prompt', {'sessionId': session['sessionId'], 'prompt': [
            {'type': 'text', 'text': f'这是 Dravion 接入验收。请只回复这一串字符，不要添加其他内容：{marker}'}]})
        record['stopReason'] = response['stopReason']
        record['markerMatched'] = ''.join(chunks).strip() == marker
        record['replyCharacters'] = len(''.join(chunks))
        assert record['markerMatched'] and record['stopReason'] == 'end_turn'
        request(4, 'session/load', {'sessionId': session['sessionId'], 'cwd': temporary, 'mcpServers': []})
        record['loadPassed'] = True
        record['pendingCleared'] = not (Path(temporary) / 'pending.json').exists()
        record['passed'] = True
    except BaseException as error:
        record['passed'] = False
        record['failure'] = str(error)
        raise
    finally:
        process.terminate()
        try:
            process.wait(timeout=25)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait(timeout=5)
        selector.close()
        record['processExited'] = process.returncode is not None
        record['exitCode'] = process.returncode
        record['elapsedMs'] = round((time.monotonic() - started) * 1000)
        record['entrySha256'] = hashlib.sha256(entry.read_bytes()).hexdigest()
        record['helperSha256'] = hashlib.sha256(helper.read_bytes()).hexdigest()
        (evidence / 'doubao-live-roundtrip.json').write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n')
print(json.dumps(record, ensure_ascii=False, indent=2))
