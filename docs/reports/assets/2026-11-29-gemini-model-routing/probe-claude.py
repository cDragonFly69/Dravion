"""Exercise the installed Claude CLI with only a synthetic temporary workspace."""
import json
import os
from pathlib import Path
import signal
import subprocess
import tempfile
import time
import importlib.util

source = Path(__file__).with_name('probe-any.py')
spec = importlib.util.spec_from_file_location('any_source', source)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
provider_id, app, base, headers = next(entry for entry in module.sources() if entry[1] == 'claude' and entry[2] == 'https://anyrouter.top/v1')
key = headers.get('Authorization', '').removeprefix('Bearer ') or headers.get('x-api-key')
result = {'client': 'claude', 'providerId': provider_id, 'model': 'gemini-4-neon', 'temporaryWorkspace': True}
with tempfile.TemporaryDirectory(prefix='tavro-gemini-claude-') as temporary:
    root = Path(temporary)
    (root / 'probe.txt').write_text('GEMINI_TOOL_OK\n')
    env = {
        'HOME': temporary, 'CLAUDE_CONFIG_DIR': str(root / 'claude'),
        'PATH': os.environ['PATH'], 'TMPDIR': temporary,
        'ANTHROPIC_BASE_URL': base, 'ANTHROPIC_MODEL': result['model'],
        'ANTHROPIC_AUTH_TOKEN': key, 'CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC': '1',
        'DISABLE_AUTOUPDATER': '1', 'DISABLE_TELEMETRY': '1',
        'API_TIMEOUT_MS': '45000', 'CLAUDE_CODE_MAX_RETRIES': '0'
    }
    args = ['/opt/homebrew/bin/claude', '-p', '--model', result['model'],
            '--output-format', 'stream-json', '--verbose', '--setting-sources', '',
            '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}',
            '--no-session-persistence', '--tools', 'Read', '--allowedTools', 'Read',
            '--max-turns', '3', '--system-prompt', 'You are running a connectivity test in a synthetic folder.',
            'Use Read to read probe.txt. Reply with its exact contents.']
    started = time.monotonic()
    process = subprocess.Popen(args, cwd=temporary, env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, start_new_session=True)
    try:
        output, errors = process.communicate(timeout=55)
        result['exitCode'] = process.returncode
    except subprocess.TimeoutExpired:
        result['timeout'] = True
        os.killpg(process.pid, signal.SIGTERM)
        try:
            output, errors = process.communicate(timeout=5)
        except subprocess.TimeoutExpired:
            os.killpg(process.pid, signal.SIGKILL)
            output, errors = process.communicate()
    result['elapsedMs'] = round((time.monotonic() - started) * 1000)
    frames = []
    for line in output.splitlines():
        try:
            frame = json.loads(line)
            if frame.get('type') in ['assistant', 'result']: frames.append(frame)
        except ValueError:
            pass
    result['frames'] = frames
    result['stderr'] = errors[-2000:]
    result['answered'] = 'GEMINI_TOOL_OK' in output
    result['processExited'] = process.poll() is not None
safe = json.dumps(result, ensure_ascii=False, indent=2).replace(key, '[redacted]')
Path(__file__).with_name('claude-cli-result.json').write_text(safe + '\n')
print(safe)
