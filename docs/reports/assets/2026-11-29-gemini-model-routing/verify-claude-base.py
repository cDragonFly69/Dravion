"""Capture the installed Claude CLI's URL using a synthetic local server and key."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import signal
import subprocess
import tempfile
import threading
import time

requests = []


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_args):
        pass

    def do_POST(self):
        length = int(self.headers.get('content-length', '0'))
        payload = json.loads(self.rfile.read(min(length, 2 * 1024 * 1024)))
        requests.append({'path': self.path, 'model': payload.get('model'),
                         'authorizationPresent': bool(self.headers.get('authorization')),
                         'requestBytes': length})
        body = json.dumps({'type': 'error', 'error': {'type': 'invalid_request_error',
                           'message': 'Synthetic URL probe complete; no upstream request.'}}).encode()
        self.send_response(400)
        self.send_header('content-type', 'application/json')
        self.send_header('content-length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)


server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
thread = threading.Thread(target=server.serve_forever)
thread.start()
results = []
try:
    for suffix in ['/v1', '']:
        with tempfile.TemporaryDirectory(prefix='tavro-claude-path-') as temporary:
            start = len(requests)
            env = {'HOME': temporary, 'CLAUDE_CONFIG_DIR': temporary + '/claude',
                   'PATH': os.environ['PATH'], 'TMPDIR': temporary,
                   'ANTHROPIC_BASE_URL': f'http://127.0.0.1:{server.server_port}{suffix}',
                   'ANTHROPIC_AUTH_TOKEN': 'synthetic-local-probe',
                   'CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC': '1', 'DISABLE_AUTOUPDATER': '1',
                   'DISABLE_TELEMETRY': '1', 'API_TIMEOUT_MS': '5000',
                   'CLAUDE_CODE_MAX_RETRIES': '0'}
            command = ['/opt/homebrew/bin/claude', '-p', '--model', 'gemini-2.5-pro',
                       '--output-format', 'json', '--setting-sources', '', '--tools', '',
                       '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}',
                       '--no-session-persistence', '--max-turns', '1', 'URL probe only.']
            process = subprocess.Popen(command, cwd=temporary, env=env, stdout=subprocess.PIPE,
                                       stderr=subprocess.PIPE, text=True, start_new_session=True)
            started = time.monotonic()
            try:
                output, errors = process.communicate(timeout=12)
            except subprocess.TimeoutExpired:
                os.killpg(process.pid, signal.SIGKILL)
                output, errors = process.communicate(timeout=3)
            results.append({'basePath': suffix or '/', 'requests': requests[start:],
                            'elapsedMs': round((time.monotonic() - started) * 1000),
                            'exitCode': process.returncode, 'processExited': process.poll() is not None})
finally:
    server.shutdown()
    server.server_close()
    thread.join(timeout=3)
result = {'syntheticOnly': True, 'externalRequests': False, 'cases': results,
          'serverClosed': not thread.is_alive()}
Path(__file__).with_name('claude-base-paths.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps(result, indent=2))
assert results[0]['requests'][0]['path'].split('?')[0] == '/v1/v1/messages'
assert results[1]['requests'][0]['path'].split('?')[0] == '/v1/messages'
