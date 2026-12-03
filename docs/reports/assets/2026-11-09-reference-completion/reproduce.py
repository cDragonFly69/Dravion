#!/usr/bin/env python3
"""Full local regression. No personal database, network benchmark or real model is used."""
import argparse
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import tempfile
import time

ROOT = Path(__file__).resolve().parents[4]
DESKTOP = ROOT / "platforms/desktop"
ENV = dict(os.environ, DEVELOPER_DIR="/Applications/Xcode.app/Contents/Developer")
parser = argparse.ArgumentParser()
parser.add_argument("--skip-build", action="store_true")
args = parser.parse_args()
LOGS = Path(tempfile.mkdtemp(prefix="dravion-reference-checks-"))
records = []


def run(name, command, cwd, limit=60):
    started = time.monotonic()
    path = LOGS / (name + ".log")
    with path.open("w") as output:
        process = subprocess.Popen(command, cwd=cwd, env=ENV, stdout=output,
                                   stderr=subprocess.STDOUT, start_new_session=True)
        try:
            code = process.wait(timeout=limit)
        except subprocess.TimeoutExpired:
            os.killpg(process.pid, signal.SIGKILL)
            process.wait()
            code = 124
    summaries = [line for line in path.read_text().splitlines()
                 if "Test run with" in line or re.search(r"Test Files|Tests\s+\d+ passed|Build complete", line)]
    records.append(dict(name=name, exit=code, seconds=round(time.monotonic()-started, 3),
                        hardTimeoutSeconds=limit, summaries=summaries))
    (LOGS / "results.json").write_text(json.dumps(records, indent=2, ensure_ascii=False))
    print(f"{name}: exit {code}; {path}", flush=True)
    if code:
        raise SystemExit(code)
    return path


if not args.skip_build:
    run("build", ["swift", "build", "--build-tests"], DESKTOP, limit=None)
listing = run("test-list", ["swift", "test", "list", "--skip-build"], DESKTOP)
tests = {line for line in listing.read_text().splitlines() if re.match(r"^\w+Tests\.\w+/", line)}
groups = json.loads(Path(__file__).with_name("native-shards.json").read_text())["runs"]
covered = set()
for group in groups:
    selected = {name for name in tests if re.search(group["filter"], name)}
    if covered & selected:
        raise SystemExit("Native groups overlap; fix the manifest.")
    covered |= selected
if not tests or covered != tests:
    raise SystemExit(f"Unmapped tests: {sorted(tests-covered)}")
for group in groups:
    run(f"native-{group['shard']}",
        ["swift", "test", "--skip-build", "--no-parallel", "--filter", group["filter"]], DESKTOP)
run("repository", ["npm", "run", "verify"], ROOT)
