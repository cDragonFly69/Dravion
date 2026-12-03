#!/usr/bin/env python3
"""Run local regression checks; no personal database or real model is used."""
import os
import json
import re
from pathlib import Path
import signal
import subprocess
import tempfile


ROOT = Path(__file__).resolve().parents[4]
DESKTOP = ROOT / "platforms/desktop"
ENV = dict(os.environ, DEVELOPER_DIR="/Applications/Xcode.app/Contents/Developer")
LOGS = Path(tempfile.mkdtemp(prefix="dravion-video-progress-checks-"))


def run(name, command, cwd, limit=60):
    with (LOGS / (name + ".log")).open("w") as output:
        process = subprocess.Popen(command, cwd=cwd, env=ENV, stdout=output,
                                   stderr=subprocess.STDOUT, start_new_session=True)
        try:
            code = process.wait(timeout=limit)
        except subprocess.TimeoutExpired:
            os.killpg(process.pid, signal.SIGKILL)
            process.wait()
            code = 124
    print(f"{name}: exit {code}; {LOGS / (name + '.log')}", flush=True)
    if code:
        raise SystemExit(code)
    return LOGS / (name + ".log")


run("build", ["swift", "build", "--build-tests"], DESKTOP, limit=None)
listing = run("test-list", ["swift", "test", "list", "--skip-build"], DESKTOP)
tests = {line for line in listing.read_text().splitlines()
         if re.match(r"^\w+Tests\.\w+/", line)}
groups = json.loads(Path(__file__).with_name("native-shards.json").read_text())["runs"]
covered = set()
for group in groups:
    selected = {name for name in tests if re.search(group["filter"], name)}
    if covered & selected:
        raise SystemExit("Native test groups overlap; update native-shards.json.")
    covered |= selected
if not tests or covered != tests:
    raise SystemExit("Native test list changed; update native-shards.json before running.")
for group in groups:
    run(f"native-{group['shard']}",
        ["swift", "test", "--skip-build", "--no-parallel", "--filter", group["filter"]], DESKTOP)
run("repository", ["npm", "run", "verify"], ROOT)
