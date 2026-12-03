#!/usr/bin/env python3
"""Local regression with a hard 60-second limit per test process group; no model calls."""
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
parser.add_argument("--targeted", action="store_true")
args = parser.parse_args()
LOGS = Path(tempfile.mkdtemp(prefix="dravion-turn-checks-"))
records = []
print(f"Logs: {LOGS}", flush=True)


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
                 if re.search(r"Test run with|Test Files|Tests\s+\d+ passed|Build complete| skipped\.| recorded an issue|✘", line)]
    records.append(dict(name=name, exit=code, seconds=round(time.monotonic()-started, 3),
                        hardTimeoutSeconds=limit, summaries=summaries))
    (LOGS / "results.json").write_text(json.dumps(records, indent=2, ensure_ascii=False))
    print(f"{name}: exit {code}; {path}", flush=True)
    print("\n".join(summaries), flush=True)
    if code:
        raise SystemExit(code)
    return path


if not args.skip_build:
    run("build", ["swift", "build", "--build-tests"], DESKTOP, limit=None)
if args.targeted:
    pattern = r"(TurnChangesTests|RelayTurnPresentationTests|WorkforceProgressTests|WorkforceActivityTests|AssistantInboxTests|RelayCodexTests|RelayTokenUsageTests|RelayTaskChatFeedTests|RichResultDocumentTests)/"
    run("targeted", ["swift", "test", "--skip-build", "--no-parallel", "--filter", pattern], DESKTOP)
else:
    listing = run("test-list", ["swift", "test", "list", "--skip-build"], DESKTOP)
    tests = {line for line in listing.read_text().splitlines() if re.match(r"^\w+Tests\.\w+/", line)}
    groups = json.loads(Path(__file__).with_name("native-shards.json").read_text())["runs"]
    covered = set()
    for group in groups:
        selected = {name for name in tests if re.search(group["filter"], name)}
        if covered & selected:
            raise SystemExit("Native groups overlap.")
        covered |= selected
    if not tests or covered != tests:
        raise SystemExit(f"Unmapped tests: {sorted(tests-covered)}")
    for group in groups:
        run(f"native-{group['shard']}",
            ["swift", "test", "--skip-build", "--no-parallel", "--filter", group["filter"]], DESKTOP)
    run("repository", ["npm", "run", "verify"], ROOT)
