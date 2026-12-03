"""Bounded Any diagnostics. Credentials stay in memory and only go to the configured host."""
import argparse
import http.client
import importlib.util
import json
import os
from pathlib import Path
import signal
import socket
import ssl
import subprocess
import tempfile
import time
from urllib.parse import urlsplit

import certifi

HERE = Path(__file__).parent
spec = importlib.util.spec_from_file_location('any_source', HERE / 'probe-any.py')
source = importlib.util.module_from_spec(spec)
spec.loader.exec_module(source)


def save(name, result, secrets=()):
    text = json.dumps(result, ensure_ascii=False, indent=2)
    for secret in secrets:
        if secret:
            text = text.replace(secret, '[redacted]')
    (HERE / name).write_text(text + '\n')
    print(text, flush=True)


def provider(args):
    host = 'anyrouter.top' if args.route == 'main' else 'a-ocnfniawgw.cn-shanghai.fcapp.run'
    return next(row for row in source.sources()
                if row[1] == 'claude' and urlsplit(row[2]).hostname == host)


def http_probe(args):
    provider_id, _, configured, auth = provider(args)
    origin = f'https://{urlsplit(configured).netloc}'
    prompt = 'Reply with exactly GEMINI_OK.'
    if args.protocol == 'messages':
        path = '/v1/messages'
        body = {'model': args.model, 'max_tokens': 256, 'stream': False,
                'messages': [{'role': 'user', 'content': prompt}]}
    elif args.protocol == 'chat':
        path = '/v1/chat/completions'
        body = {'model': args.model, 'max_tokens': 256, 'stream': False,
                'messages': [{'role': 'user', 'content': prompt}]}
    elif args.protocol == 'google':
        path = f'/v1beta/models/{args.model}:generateContent'
        body = {'contents': [{'role': 'user', 'parts': [{'text': prompt}]}],
                'generationConfig': {'maxOutputTokens': 256}}
    elif args.protocol == 'catalog':
        path, body = '/v1/models', None
    else:
        path, body = '/', None
    result = {'checkedAt': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
              'providerId': provider_id, 'endpoint': origin + path,
              'protocol': args.protocol, 'model': args.model if body else None,
              'tlsVerificationEnabled': True, 'redirectsFollowed': False, 'timingsMs': {}}
    headers = {**auth, 'content-type': 'application/json'} if args.protocol != 'public' else {}
    started = time.monotonic()
    connection = http.client.HTTPSConnection(urlsplit(origin).hostname, timeout=15,
                                             context=ssl.create_default_context(cafile=certifi.where()))
    phase = 'dns'
    transport = None
    try:
        family = {'ipv4': socket.AF_INET, 'ipv6': socket.AF_INET6, 'auto': socket.AF_UNSPEC}[args.family]
        addresses = socket.getaddrinfo(connection.host, 443, family=family, type=socket.SOCK_STREAM)
        result['timingsMs']['dns'] = round((time.monotonic() - started) * 1000)
        family, kind, proto, _, address = addresses[0]
        result['addressFamily'] = 'IPv6' if family == socket.AF_INET6 else 'IPv4'
        phase = 'tcp'
        transport = socket.socket(family, kind, proto)
        transport.settimeout(15)
        transport.connect(address)
        result['timingsMs']['tcpConnected'] = round((time.monotonic() - started) * 1000)
        phase = 'tls'
        connection.sock = connection._context.wrap_socket(transport, server_hostname=connection.host)
        result['timingsMs']['tlsReady'] = round((time.monotonic() - started) * 1000)
        connection.sock.settimeout(40)
        phase = 'send'
        connection.request('POST' if body else 'GET', path,
                           json.dumps(body).encode() if body else None, headers)
        result['timingsMs']['requestSent'] = round((time.monotonic() - started) * 1000)
        phase = 'response-headers'
        response = connection.getresponse()
        result['timingsMs']['headers'] = round((time.monotonic() - started) * 1000)
        result['status'] = response.status
        result['responseHeaders'] = {name: response.getheader(name) for name in
                                     ['content-type', 'server', 'retry-after', 'x-request-id']
                                     if response.getheader(name)}
        phase = 'response-body'
        data = response.read(128 * 1024)
        result['bodyBytes'] = len(data)
        try:
            parsed = json.loads(data)
            if args.protocol == 'catalog':
                result['models'] = [entry.get('id') for entry in parsed.get('data', [])]
            else:
                result['response'] = parsed
        except ValueError:
            result['bodyPreview'] = data.decode(errors='replace')[:1200]
        result['answered'] = response.status == 200 and b'GEMINI_OK' in data
    except (OSError, ValueError, http.client.HTTPException) as error:
        result.update({'failedPhase': phase, 'errorType': type(error).__name__, 'error': str(error)})
    finally:
        connection.close()
        if transport is not None:
            transport.close()
    result['elapsedMs'] = round((time.monotonic() - started) * 1000)
    save(args.output, result, [value.removeprefix('Bearer ') for value in auth.values()])


def cli_probe(args):
    provider_id, _, configured, auth = provider(args)
    key = auth.get('Authorization', '').removeprefix('Bearer ') or auth.get('x-api-key')
    base = f'https://{urlsplit(configured).netloc}'
    result = {'checkedAt': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
              'client': 'claude', 'providerId': provider_id, 'model': args.model,
              'baseURL': base, 'officialReference': 'https://docs.anyrouter.top/',
              'temporaryWorkspace': True}
    with tempfile.TemporaryDirectory(prefix='tavro-any-official-') as temporary:
        root = Path(temporary)
        env = {'HOME': temporary, 'CLAUDE_CONFIG_DIR': str(root / 'claude'),
               'PATH': os.environ['PATH'], 'TMPDIR': temporary,
               'ANTHROPIC_BASE_URL': base, 'ANTHROPIC_MODEL': args.model,
               'ANTHROPIC_AUTH_TOKEN': key, 'CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC': '1',
               'DISABLE_AUTOUPDATER': '1', 'DISABLE_TELEMETRY': '1',
               'API_TIMEOUT_MS': '40000', 'CLAUDE_CODE_MAX_RETRIES': '0'}
        command = ['/opt/homebrew/bin/claude', '-p', '--model', args.model,
                   '--output-format', 'stream-json', '--verbose', '--setting-sources', '',
                   '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}',
                   '--no-session-persistence', '--tools', '', '--max-turns', '1',
                   'Reply with exactly GEMINI_OK.']
        started = time.monotonic()
        process = subprocess.Popen(command, cwd=temporary, env=env, stdout=subprocess.PIPE,
                                   stderr=subprocess.PIPE, text=True, start_new_session=True)
        try:
            output, errors = process.communicate(timeout=50)
        except subprocess.TimeoutExpired:
            result['timeout'] = True
            os.killpg(process.pid, signal.SIGTERM)
            try:
                output, errors = process.communicate(timeout=3)
            except subprocess.TimeoutExpired:
                os.killpg(process.pid, signal.SIGKILL)
                output, errors = process.communicate(timeout=3)
        result['elapsedMs'] = round((time.monotonic() - started) * 1000)
        result['exitCode'] = process.returncode
        frames = []
        for line in output.splitlines():
            try:
                frame = json.loads(line)
            except ValueError:
                continue
            if frame.get('type') in ['assistant', 'result']:
                frames.append(frame)
        result['frames'] = frames
        result['stderr'] = errors[-2000:]
        result['answered'] = process.returncode == 0 and 'GEMINI_OK' in output
        result['processExited'] = process.poll() is not None
    result['temporaryWorkspaceRemoved'] = not root.exists()
    save(args.output, result, [key])


def sdk_probe(args):
    _, _, configured, auth = provider(args)
    key = auth.get('Authorization', '').removeprefix('Bearer ') or auth.get('x-api-key')
    env = {'PATH': os.environ['PATH'], 'PROBE_ANY_BASE': f'https://{urlsplit(configured).netloc}',
           'PROBE_ANY_TOKEN': key}
    run = subprocess.run(['node', str(HERE / 'probe-official-sdk.mjs')], env=env, capture_output=True,
                         text=True, timeout=25)
    if run.returncode:
        result = {'exitCode': run.returncode, 'error': run.stderr[-2000:]}
    else:
        result = json.loads(run.stdout)
    save(args.output, result, [key])


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('mode', choices=['http', 'cli', 'sdk'])
    parser.add_argument('--model', default='gemini-2.5-pro')
    parser.add_argument('--protocol', choices=['public', 'catalog', 'messages', 'chat', 'google'],
                        default='messages')
    parser.add_argument('--output', required=True)
    parser.add_argument('--route', choices=['main', 'configured-optimized'], default='main')
    parser.add_argument('--family', choices=['ipv4', 'ipv6', 'auto'], default='auto')
    args = parser.parse_args()
    if Path(args.output).name != args.output or not args.output.endswith('.json'):
        parser.error('--output must be a JSON filename')
    if any(char not in 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-._' for char in args.model):
        parser.error('Invalid model ID')
    {'cli': cli_probe, 'sdk': sdk_probe, 'http': http_probe}[args.mode](args)
