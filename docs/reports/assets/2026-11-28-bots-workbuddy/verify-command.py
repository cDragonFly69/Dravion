import argparse
import datetime
import glob
import hashlib
import json
import os
from pathlib import Path
import shlex
import shutil
import signal
import subprocess
import tempfile
import time

ROOT = Path(__file__).resolve().parents[4]
EVIDENCE = ROOT / 'docs/reports/assets/2026-11-28-bots-workbuddy/verification'
ENVIRONMENT = {
    'ORCA_PNPM_GLOBAL_VIRTUAL_STORE': '0',
    'PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN': 'false',
    'PNPM_CONFIG_STORE_DIR': '/private/tmp/dravion-orca-pnpm-store',
    'PNPM_CONFIG_REGISTRY': 'https://registry.npmjs.org',
    'ORCA_BACKGROUND_LAUNCH': '1',
}


def source_hashes(patterns):
    paths = set()
    for pattern in patterns:
        paths.update(Path(path) for path in glob.glob(str(ROOT / pattern), recursive=True))
    return {
        str(path.relative_to(ROOT)): hashlib.sha256(path.read_bytes()).hexdigest()
        for path in sorted(paths)
        if path.is_file()
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--name', required=True)
    parser.add_argument('--timeout', type=int, default=60)
    parser.add_argument('--append', action='store_true')
    parser.add_argument('--isolate', action='store_true')
    parser.add_argument('--source', action='append', default=[])
    parser.add_argument('command', nargs=argparse.REMAINDER)
    args = parser.parse_args()
    command = args.command[1:] if args.command[:1] == ['--'] else args.command
    if not command:
        parser.error('a command is required')
    overrides = dict(ENVIRONMENT)
    unset = []
    isolation = None
    if args.isolate:
        isolation = Path(tempfile.mkdtemp(prefix='dravion-bots-check-', dir='/private/tmp'))
        overrides.update({
            'HOME': str(isolation / 'home'),
            'USERPROFILE': str(isolation / 'home'),
            'XDG_CONFIG_HOME': str(isolation / 'config'),
            'XDG_CACHE_HOME': str(isolation / 'cache'),
            'XDG_DATA_HOME': str(isolation / 'data'),
            'XDG_STATE_HOME': str(isolation / 'state'),
            'ORCA_USER_DATA_PATH': str(isolation / 'orca-user-data'),
            'npm_config_cache': str(isolation / 'npm-cache'),
            'npm_config_userconfig': str(isolation / 'npmrc'),
        })
        for name in ['HOME', 'XDG_CONFIG_HOME', 'XDG_CACHE_HOME', 'XDG_DATA_HOME', 'XDG_STATE_HOME', 'ORCA_USER_DATA_PATH', 'npm_config_cache']:
            Path(overrides[name]).mkdir(parents=True, exist_ok=True)
        Path(overrides['npm_config_userconfig']).write_text('')
        unset = ['CODEX_HOME', 'ORCA_CODEX_HOME', 'CLAUDE_CONFIG_DIR', 'ORCA_CODEX_LAUNCH_PREFLIGHT']
    env = {name: value for name, value in os.environ.items() if name not in unset}
    env.update(overrides)
    env['PATH'] = str(ROOT / '.dravion/orca-toolchain/node_modules/.bin') + os.pathsep + env.get('PATH', '')
    before = source_hashes(args.source)
    started = datetime.datetime.now(datetime.timezone.utc).isoformat()
    clock = time.monotonic()
    child = None
    timed_out = False
    try:
        child = subprocess.Popen(command, cwd=ROOT, env=env, stdout=subprocess.PIPE,
                                 stderr=subprocess.STDOUT, text=True, start_new_session=True)
        try:
            output, _ = child.communicate(timeout=args.timeout)
        except subprocess.TimeoutExpired:
            timed_out = True
            os.killpg(child.pid, signal.SIGKILL)
            output, _ = child.communicate(timeout=10)
    finally:
        if child is not None and child.poll() is None:
            os.killpg(child.pid, signal.SIGKILL)
            child.communicate(timeout=10)
        if isolation is not None:
            shutil.rmtree(isolation)

    after = source_hashes(args.source)
    record = {
        'startedUtc': started,
        'finishedUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'command': command,
        'workingDirectory': str(ROOT),
        'environmentOverrides': overrides,
        'environmentUnset': unset,
        'pathPrefix': str(ROOT / '.dravion/orca-toolchain/node_modules/.bin'),
        'hardTimeoutSeconds': args.timeout,
        'elapsedSeconds': round(time.monotonic() - clock, 3),
        'exitCode': child.returncode,
        'timedOut': timed_out,
        'sourcesUnchanged': before == after if args.source else None,
        'isolationRemoved': not isolation.exists() if isolation is not None else None,
        'sha256Before': before,
        'sha256After': after,
    }
    EVIDENCE.mkdir(parents=True, exist_ok=True)
    result_file = EVIDENCE / f'{args.name}.result.json'
    result_file.write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n')
    text_file = EVIDENCE / f'{args.name}.txt'
    with text_file.open('a' if args.append else 'w') as stream:
        if args.append:
            stream.write('\nLatest source verification:\n')
        stream.write('Command: ' + shlex.join(command) + '\n')
        stream.write(json.dumps(record, ensure_ascii=False, indent=2) + '\n\n')
        stream.write('Combined stdout/stderr:\n' + output + '\n')
    print(json.dumps({key: record[key] for key in ['startedUtc', 'elapsedSeconds', 'exitCode', 'timedOut', 'sourcesUnchanged']}, ensure_ascii=False))
    print('Evidence: ' + str(text_file))
    if child.returncode != 0 or timed_out:
        print(output[-16000:])
    else:
        print(output[-2500:])
    return 124 if timed_out else child.returncode


if __name__ == '__main__':
    raise SystemExit(main())
