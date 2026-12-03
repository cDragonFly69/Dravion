#!/usr/bin/env python3
"""Compare native startup with no network and fresh synthetic configuration."""
import hashlib
import json
import os
from pathlib import Path
import signal
import subprocess
import tempfile
import time

BINARY = Path('/opt/homebrew/lib/node_modules/@anthropic-ai/claude-code/bin/claude.exe')
RESULT = Path('/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-10-client-employee-routing/claude-timezone-startup-probe.json')


def probe(allow_timezone):
    with tempfile.TemporaryDirectory(prefix='dravion-claude-offline-', dir='/private/tmp') as folder:
        root = Path(folder)
        workspace, runtime = root / 'workspace', root / 'runtime'
        home, config, temporary = runtime / 'home', runtime / 'config', runtime / 'tmp'
        for directory in [workspace, home, config, temporary]:
            directory.mkdir(parents=True, exist_ok=True)
        read_roots = ['/System', '/usr', '/bin', '/sbin', '/Library', '/opt/homebrew', '/Applications', '/dev', str(root)]
        profile = '\n'.join([
            '(version 1)', '(allow default)', '(deny network*)',
            '(deny file-read-data)', '(deny file-write*)',
            '(deny syscall-unix (syscall-number 202) (syscall-number 274) (syscall-number 26) (syscall-number 336))',
            '(deny appleevent-send)', '(deny sysctl-read)',
            '(allow sysctl-read (sysctl-name-prefix "hw.") (sysctl-name "kern.osrelease") (sysctl-name "kern.ostype") (sysctl-name "kern.osversion"))',
            '(allow file-read-data ' + ' '.join('(subpath ' + json.dumps(path) + ')' for path in read_roots) + ' (literal "/") (literal "/private") (literal "/private/tmp"))',
            '(allow file-write* (subpath ' + json.dumps(str(root)) + ') (literal "/dev/null"))',
            '(allow file-write-data (regex #"^/dev/(ptmx|ttys[0-9]+)$"))',
        ])
        if allow_timezone:
            profile += '\n(allow file-read-data (subpath "/private/var/db/timezone"))'
        environment = {
            'PATH': '/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin',
            'HOME': str(home), 'CLAUDE_CONFIG_DIR': str(config),
            'TMPDIR': str(temporary), 'CLAUDE_CODE_TMPDIR': str(temporary),
            'ANTHROPIC_API_KEY': 'offline-synthetic-no-real-credential',
            'ANTHROPIC_BASE_URL': 'http://127.0.0.1:9',
            'CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC': '1',
            'DISABLE_AUTOUPDATER': '1',
            'DEVELOPER_DIR': '/Applications/Xcode.app/Contents/Developer',
        }
        arguments = [
            '/usr/bin/sandbox-exec', '-p', profile, str(BINARY), '-p',
            '--verbose', '--output-format', 'stream-json',
            '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}',
            '--permission-mode', 'acceptEdits', '--no-chrome',
            '--permission-prompts', 'none', '--safe-mode',
            '--disable-slash-commands', '--no-session-persistence',
            '--model', 'claude-opus-5-5', '--effort', 'medium',
            '--max-turns', '1',
        ]
        started = time.monotonic()
        process = subprocess.Popen(arguments, cwd=workspace, env=environment,
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
            text=True, start_new_session=True)
        timed_out = False
        try:
            stdout, stderr = process.communicate('Reply exactly OFFLINE_STARTUP_PROBE. Do not use tools.', timeout=12)
        except subprocess.TimeoutExpired:
            timed_out = True
            os.killpg(process.pid, signal.SIGKILL)
            stdout, stderr = process.communicate()
        return {
            'allowPublicTimezoneData': allow_timezone,
            'exitCode': process.returncode, 'timedOut': timed_out,
            'elapsedSeconds': round(time.monotonic() - started, 3),
            'stdout': stdout[-16000:], 'stderr': stderr[-4000:],
            'runtimeEntries': sorted(str(path.relative_to(runtime)) for path in runtime.rglob('*')),
        }


results = [probe(False), probe(True)]
data = {
    'binary': str(BINARY), 'binarySHA256': hashlib.sha256(BINARY.read_bytes()).hexdigest(),
    'networkPolicy': 'deny network*; loopback discard endpoint; synthetic API credential and fresh HOME/CLAUDE_CONFIG_DIR',
    'modelCallsPermitted': False,
    'realCredentialFilesReadOrCopiedByProbe': False,
    'scope': 'Offline native startup comparison only, not a model benchmark',
    'results': results,
}
RESULT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
print(json.dumps(data, ensure_ascii=False, indent=2))
