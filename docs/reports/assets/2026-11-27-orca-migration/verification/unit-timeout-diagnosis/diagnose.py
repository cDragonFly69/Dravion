import argparse
import datetime
import json
import os
import pathlib
import signal
import subprocess
import time


parser = argparse.ArgumentParser()
parser.add_argument('--root', required=True)
parser.add_argument('--name', required=True)
parser.add_argument('--selected')
parser.add_argument('--start', type=int, default=0)
parser.add_argument('--end', type=int)
parser.add_argument('--tests', nargs='*')
parser.add_argument('--wrapper-only', action='store_true')
parser.add_argument('--gate', action='store_true')
parser.add_argument('--command-json')
args = parser.parse_args()
evidence = pathlib.Path('/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-27-orca-migration/verification/unit-timeout-diagnosis')
evidence.mkdir(parents=True, exist_ok=True)
tests = [] if args.gate or args.command_json else args.tests or json.load(open(args.selected))[args.start:args.end]
env = os.environ.copy()
env.update({
    'PATH': '/private/tmp/dravion-orca-toolchain/node_modules/.bin:' + env['PATH'],
    'ORCA_PNPM_GLOBAL_VIRTUAL_STORE': '0',
    'npm_config_store_dir': '/private/tmp/dravion-orca-pnpm-store',
    'npm_config_registry': 'https://registry.npmjs.org',
})
command = (['node', 'config/scripts/test-runtime/execution-policy/run-vitest.mjs', 'run']
           if args.wrapper_only else ['pnpm', 'test'])
command += tests
if args.wrapper_only:
    command += ['--config', 'config/vitest.config.ts']
command += ['--maxWorkers=2', '--reporter=verbose']
process_timeout = 60
if args.gate:
    command = ['node', 'config/scripts/preflight/changed-checks/check-changed.mjs',
               '--base=HEAD', '--maxWorkers=2', '--timeout=1']
    # The official gate enforces 60 seconds separately on every step. This outer
    # watchdog bounds the full multi-step gate without extending any test process.
    process_timeout = 240
if args.command_json:
    command = json.loads(args.command_json)


def processes():
    table = subprocess.run(
        ['ps', '-axo', 'pid=,ppid=,pgid=,etime=,state=,command='],
        capture_output=True, text=True, check=True,
    ).stdout
    result = {}
    for line in table.splitlines():
        fields = line.split(None, 5)
        if len(fields) == 6:
            pid, ppid, pgid = map(int, fields[:3])
            result[pid] = dict(pid=pid, ppid=ppid, pgid=pgid,
                               elapsed=fields[3], state=fields[4], command=fields[5])
    return result


known = {}


def descendants(root_pid):
    table = processes()
    ours = {root_pid}
    changed = True
    while changed:
        changed = False
        for pid, row in table.items():
            if pid not in ours and (row['ppid'] in ours or row['pgid'] == root_pid):
                ours.add(pid)
                changed = True
    for pid in ours:
        if pid in table:
            known[pid] = table[pid]['command']
    return [table[pid] for pid in sorted(ours) if pid in table]


meta = dict(name=args.name, cwd=args.root, command=command, timeout_seconds=process_timeout,
            gate_per_step_timeout_seconds=60 if args.gate else None,
            started_at=datetime.datetime.now(datetime.timezone.utc).isoformat(),
            environment={key: env[key] for key in [
                'ORCA_PNPM_GLOBAL_VIRTUAL_STORE', 'npm_config_store_dir', 'npm_config_registry'
            ]}, tests=tests, snapshots=[])
meta['node'] = subprocess.run(['node', '-p', 'JSON.stringify({version:process.version,execPath:process.execPath})'],
                              env=env, text=True, capture_output=True, check=True).stdout.strip()
meta['pnpm'] = subprocess.run(['pnpm', '--version'], env=env, text=True, capture_output=True, check=True).stdout.strip()
log_path = evidence / (args.name + '.txt')
with log_path.open('w') as log:
    started = time.monotonic()
    child = subprocess.Popen(command, cwd=args.root, env=env, stdout=log,
                             stderr=subprocess.STDOUT, start_new_session=True)
    meta['pid'] = child.pid
    checkpoint = 1
    timeout = False
    try:
        while child.poll() is None:
            elapsed = time.monotonic() - started
            if elapsed >= checkpoint:
                meta['snapshots'].append(dict(seconds=round(elapsed, 3), processes=descendants(child.pid)))
                checkpoint += 10
            if elapsed >= process_timeout:
                timeout = True
                meta['timeout_processes'] = descendants(child.pid)
                os.killpg(child.pid, signal.SIGTERM)
                try:
                    child.wait(timeout=2)
                except subprocess.TimeoutExpired:
                    os.killpg(child.pid, signal.SIGKILL)
                    child.wait(timeout=2)
                break
            time.sleep(min(0.1, max(0.001, process_timeout - elapsed)))
    finally:
        if child.poll() is None:
            os.killpg(child.pid, signal.SIGKILL)
            child.wait(timeout=2)
        table = processes()
        remaining = [row for pid, row in table.items()
                     if pid != child.pid and pid in known and row['command'] == known[pid]
                     and not row['state'].startswith('Z')]
        meta['remaining_after_exit'] = remaining
        for row in remaining:
            try:
                os.kill(row['pid'], signal.SIGKILL)
            except ProcessLookupError:
                pass
        meta.update(exit_code=child.returncode, timed_out=timeout,
                    elapsed_seconds=round(time.monotonic() - started, 3),
                    finished_at=datetime.datetime.now(datetime.timezone.utc).isoformat())
        (evidence / (args.name + '.json')).write_text(json.dumps(meta, indent=2) + '\n')
print(json.dumps({key: meta[key] for key in ['name', 'exit_code', 'timed_out', 'elapsed_seconds']}), flush=True)
print(str(log_path), flush=True)
print(log_path.read_text()[-18000:], flush=True)
