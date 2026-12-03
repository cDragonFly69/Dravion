"""Exercise the installed Codex CLI against synthetic loopback responses, with external networking denied."""
import argparse
import base64
from contextlib import ExitStack
from datetime import datetime, timezone
import http.server
import json
import os
from pathlib import Path
import queue
import signal
import subprocess
import tempfile
import threading
import time


def stop(child):
    try:
        os.killpg(child.pid, signal.SIGTERM)
        child.wait(timeout=3)
    except ProcessLookupError:
        pass
    except subprocess.TimeoutExpired:
        os.killpg(child.pid, signal.SIGKILL)
        child.wait(timeout=3)


def probe(args, fixed, resume=False, oauth=False):
    requests = []
    upgrades = []
    notifications = []
    diagnostics = []
    received = queue.Queue()

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            if self.headers.get('Upgrade', '').lower() == 'websocket':
                upgrades.append(time.monotonic())
                self.send_response(426)
                self.end_headers()
            else:
                self.send_error(404)

        def do_POST(self):
            payload = self.rfile.read(int(self.headers['Content-Length']))
            if self.headers.get('Content-Encoding') == 'zstd':
                payload = subprocess.check_output(['node', '-e', 'const fs=require("node:fs");process.stdout.write(require("node:zlib").zstdDecompressSync(fs.readFileSync(0)))'], input=payload, timeout=3)
            body = json.loads(payload)
            requests.append({'path': self.path, 'model': body.get('model'), 'bytes': len(json.dumps(body)), 'at': time.monotonic(), 'historyRetained': 'Original synthetic conversation marker.' in json.dumps(body.get('input')), 'oauthAccountPreserved': self.headers.get('ChatGPT-Account-ID') == 'synthetic-account'})
            response_id = f'resp_synthetic_{len(requests)}'
            item = {'id': 'msg_synthetic', 'type': 'message', 'status': 'completed', 'role': 'assistant', 'content': [{'type': 'output_text', 'text': 'SYNTHETIC_OK', 'annotations': []}]}
            response = {'id': response_id, 'object': 'response', 'status': 'completed', 'model': args.model, 'output': [item], 'usage': {'input_tokens': 100, 'input_tokens_details': {'cached_tokens': 80}, 'output_tokens': 5, 'output_tokens_details': {'reasoning_tokens': 0}, 'total_tokens': 105}}
            events = [
                {'type': 'response.created', 'response': {**response, 'status': 'in_progress', 'output': []}},
                {'type': 'response.output_item.added', 'output_index': 0, 'item': {**item, 'status': 'in_progress', 'content': []}},
                {'type': 'response.output_text.delta', 'item_id': item['id'], 'output_index': 0, 'content_index': 0, 'delta': 'SYNTHETIC_OK'},
                {'type': 'response.output_item.done', 'output_index': 0, 'item': item},
                {'type': 'response.completed', 'response': response}
            ]
            self.send_response(200)
            self.send_header('Content-Type', 'text/event-stream')
            self.end_headers()
            for event in events:
                self.wfile.write(f'event: {event["type"]}\ndata: {json.dumps(event)}\n\n'.encode())
                self.wfile.flush()

        def log_message(self, *_):
            pass

    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Handler)
    serving = threading.Thread(target=server.serve_forever, daemon=True)
    serving.start()
    try:
        with tempfile.TemporaryDirectory(prefix='dravion-runtime-probe-') as directory, ExitStack() as clean:
            home = Path(directory)
            codex_home = home / '.codex'
            codex_home.mkdir()
            cached = json.loads(args.catalog.read_text())['models']
            selected = next(model for model in cached if model['slug'] == args.model)
            unrelated = next(model for model in cached if model['slug'] != args.model)
            (codex_home / 'models_cache.json').write_text(json.dumps({'models': [selected]}))
            catalog = codex_home / 'custom.json'
            catalog.write_text(json.dumps({'models': [unrelated]}))
            config = (
                f'model = {json.dumps(args.model)}\nmodel_catalog_json = {json.dumps(str(catalog))}\n'
                f'openai_base_url = "http://127.0.0.1:{server.server_port}/v1"\n'
                'model_provider = "openai"\ncli_auth_credentials_store = "file"\n'
            )
            (codex_home / 'config.toml').write_text(config)
            if oauth:
                def jwt(payload):
                    encode = lambda value: base64.urlsafe_b64encode(json.dumps(value).encode()).decode().rstrip('=')
                    return f'{encode({"alg": "none"})}.{encode(payload)}.synthetic'
                claims = {'exp': int(time.time()) + 3600, 'email': 'synthetic@example.invalid', 'https://api.openai.com/auth': {'chatgpt_account_id': 'synthetic-account', 'chatgpt_plan_type': 'plus', 'chatgpt_user_id': 'synthetic-user'}}
                auth = {'auth_mode': 'chatgpt', 'tokens': {'id_token': jwt(claims), 'access_token': jwt(claims), 'refresh_token': 'synthetic-refresh', 'account_id': 'synthetic-account'}, 'last_refresh': datetime.now(timezone.utc).isoformat()}
            else:
                auth = {'OPENAI_API_KEY': 'synthetic-no-real-credentials'}
            (codex_home / 'auth.json').write_text(json.dumps(auth))
            policy = home / 'network.sb'
            policy.write_text('(version 1)\n(allow default)\n(deny network*)\n(allow network-outbound (remote ip "localhost:*"))\n')
            env = {'HOME': directory, 'CODEX_HOME': str(codex_home), 'TMPDIR': directory, 'PATH': os.environ['PATH'], 'PROBE_KEY': 'synthetic-no-real-credentials', 'ORCA_BACKGROUND_LAUNCH': '1'}
            overrides = []
            if fixed:
                script = 'const m = await import(process.argv[1]); const input = JSON.parse(process.argv[2]); console.log(JSON.stringify(await m.prepareCodexRuntimeModelArgs(input)))'
                overrides = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', script, str(args.module), json.dumps({'codexHome': str(codex_home), 'model': args.model, 'args': [], 'metadataHomes': [str(codex_home)], 'catalogDirectory': str(home / 'generated')})], env=env, text=True, timeout=10))
            child = subprocess.Popen(['/usr/bin/sandbox-exec', '-f', str(policy), str(args.cli), *overrides, 'app-server'], cwd=home, env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, start_new_session=True)
            clean.callback(stop, child)

            def read_messages():
                for line in child.stdout:
                    message = json.loads(line)
                    if 'method' in message:
                        notifications.append(message)
                    received.put(message)

            def read_diagnostics():
                for line in child.stderr:
                    diagnostics.append(line.rstrip())

            threading.Thread(target=read_messages, daemon=True).start()
            threading.Thread(target=read_diagnostics, daemon=True).start()
            request_id = 0

            def rpc(method, params):
                nonlocal request_id
                request_id += 1
                child.stdin.write(json.dumps({'id': request_id, 'method': method, 'params': params}) + '\n')
                child.stdin.flush()
                deadline = time.monotonic() + 15
                while time.monotonic() < deadline:
                    try:
                        result = received.get(timeout=0.2)
                    except queue.Empty:
                        if child.poll() is not None:
                            raise RuntimeError(f'CLI exited: {diagnostics[-8:]}')
                        continue
                    if result.get('id') == request_id:
                        if 'error' in result:
                            raise RuntimeError(result['error'])
                        return result['result']
                raise TimeoutError(method)

            rpc('initialize', {'clientInfo': {'name': 'dravion_runtime_probe', 'version': '1'}, 'capabilities': {'experimentalApi': True}})
            child.stdin.write('{"method":"initialized","params":{}}\n')
            child.stdin.flush()
            effective = rpc('config/read', {})['config']
            provider_id = 'dravion_openai_https' if fixed else 'openai'
            opened = rpc('thread/start', {'cwd': directory, 'model': args.model, 'modelProvider': 'openai' if resume else provider_id, 'approvalPolicy': 'never', 'sandbox': 'read-only'})
            original_id = opened['thread']['id']
            if resume:
                seeded = rpc('turn/start', {'threadId': original_id, 'input': [{'type': 'text', 'text': 'Original synthetic conversation marker.'}]})
                deadline = time.monotonic() + 20
                while not any(n.get('method') == 'turn/completed' and n['params']['turn']['id'] == seeded['turn']['id'] for n in notifications):
                    if time.monotonic() > deadline:
                        raise TimeoutError('seed turn')
                    threading.Event().wait(0.05)
                rpc('thread/unsubscribe', {'threadId': original_id})
                resumed = rpc('thread/resume', {'threadId': original_id, 'excludeTurns': True, 'cwd': directory})
                assert resumed['modelProvider'] == 'openai'
                rpc('thread/unsubscribe', {'threadId': original_id})
                opened = rpc('thread/fork', {'threadId': original_id, 'excludeTurns': True, 'modelProvider': provider_id, 'model': args.model, 'cwd': directory, 'approvalPolicy': 'never', 'sandbox': 'read-only'})
                assert opened['thread']['id'] != original_id
                requests.clear()
                upgrades.clear()
                notifications.clear()
            start = time.monotonic()
            turn = rpc('turn/start', {'threadId': opened['thread']['id'], 'input': [{'type': 'text', 'text': 'Synthetic transport check.'}]})
            turn_id = turn['turn']['id']
            deadline = time.monotonic() + 20
            while time.monotonic() < deadline:
                if any(n.get('method') == 'turn/completed' and n['params']['turn']['id'] == turn_id for n in notifications):
                    break
                threading.Event().wait(0.05)
            else:
                raise TimeoutError(f'turn completion; diagnostics={diagnostics[-8:]}')
            elapsed = round((time.monotonic() - start) * 1000)
            completed = next(n for n in notifications if n.get('method') == 'turn/completed' and n['params']['turn']['id'] == turn_id)
            token_events = [n['params'] for n in notifications if n.get('method') == 'thread/tokenUsage/updated']
            answer = any(n.get('method') == 'item/agentMessage/delta' and 'SYNTHETIC_OK' in n['params'].get('delta', '') for n in notifications)
            assert completed['params']['turn']['status'] == 'completed', completed
            assert answer, 'CLI did not deliver the synthetic answer'
            assert len(requests) == 1, requests
            assert requests[0]['model'] == args.model
            assert opened['modelProvider'] == provider_id
            if resume:
                assert requests[0]['historyRetained'], 'Continuation lost the original conversation'
            if oauth:
                assert requests[0]['oauthAccountPreserved'], 'Alias did not retain the synthetic OAuth account'
            assert (codex_home / 'config.toml').read_text() == config
            assert json.loads(catalog.read_text())['models'] == [unrelated]
            provider = effective.get('model_providers', {}).get(provider_id, {})
            return {'fixed': fixed, 'resumed': resume, 'authMode': 'synthetic-oauth' if oauth else 'synthetic-api-key', 'oauthAccountPreserved': requests[0]['oauthAccountPreserved'] if oauth else None, 'historyRetained': requests[0]['historyRetained'] if resume else None, 'syntheticAnswerReceived': answer, 'turnCompleted': True, 'httpRequests': len(requests), 'websocketUpgrades': len(upgrades), 'elapsedMs': elapsed, 'firstHttpMs': round((requests[0]['at'] - start) * 1000), 'requestModel': requests[0]['model'], 'provider': opened['modelProvider'], 'supportsWebsockets': provider.get('supports_websockets'), 'metadataWarning': any(n.get('method') == 'warning' and 'Model metadata' in n['params'].get('message', '') for n in notifications), 'contextWindows': sorted({n['tokenUsage']['modelContextWindow'] for n in token_events}), 'usageEvents': token_events, 'sourceConfigUnchanged': True, 'sourceCatalogUnchanged': True}
    finally:
        server.shutdown()
        server.server_close()
        serving.join(timeout=2)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cli', type=Path, required=True)
    parser.add_argument('--catalog', type=Path, required=True)
    parser.add_argument('--module', type=Path, required=True)
    parser.add_argument('--model', default='gpt-6.1-sol')
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    results = [probe(args, False), probe(args, True), probe(args, True, resume=True), probe(args, True, oauth=True)]
    assert results[0]['websocketUpgrades'] > 0, results
    assert results[1]['websocketUpgrades'] == 0, results
    assert results[2]['websocketUpgrades'] == 0 and results[2]['historyRetained'], results
    assert results[0]['metadataWarning'] and not results[1]['metadataWarning'], results
    args.output.write_text(json.dumps({'syntheticOnly': True, 'externalNetworkDenied': True, 'realCredentialsRead': False, 'realModelResponseTested': False, 'baselineUpgradeResponse': 426, 'results': results, 'cleanup': True}, indent=2) + '\n')
    print(json.dumps({'passed': True, 'results': [{k: v for k, v in r.items() if k != 'usageEvents'} for r in results]}))
