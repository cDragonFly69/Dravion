#!/usr/bin/env python3
"""Re-run the recorded native test groups, enforcing a 60-second process-group limit."""
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import tempfile
import time


def run(command, cwd, log):
    started = time.monotonic()
    with log.open("wb") as output:
        process = subprocess.Popen(command, cwd=cwd, stdout=output, stderr=subprocess.STDOUT,
                                   start_new_session=True)
        try:
            code = process.wait(timeout=60)
        except subprocess.TimeoutExpired:
            os.killpg(process.pid, signal.SIGKILL)
            process.wait()
            raise SystemExit(f"60-second process-group limit exceeded: {log}")
    if code:
        raise SystemExit(f"Exit {code}: {log}")
    print(f"Passed in {time.monotonic() - started:.3f}s: {log}", flush=True)


def main():
    evidence = Path(__file__).resolve().parent
    desktop = evidence.parents[3] / "platforms" / "desktop"
    manifest = json.loads((evidence / "native-shards.json").read_text())
    output = Path(tempfile.mkdtemp(prefix="dravion-cindy-native-"))
    listing = output / "test-list.txt"
    run(["swift", "test", "list", "--skip-build"], desktop, listing)
    tests = [line.strip() for line in listing.read_text().splitlines()
             if re.match(r"^[A-Za-z][A-Za-z0-9_]*Tests\.[^/]+/", line)]
    if len(tests) != manifest["listedTestFunctions"]:
        raise SystemExit("Test inventory changed; update the grouping before using this archived manifest.")
    filters = [re.compile(item["filter"]) for item in manifest["runs"]]
    if any(sum(bool(pattern.search(test)) for pattern in filters) != 1 for test in tests):
        raise SystemExit("Recorded groups do not cover every current test exactly once.")
    for group in manifest["runs"]:
        run(["swift", "test", "--skip-build", "--no-parallel", "--filter", group["filter"]],
            desktop, output / f"native-shard-{group['shard']}.log")
    print(f"Full output: {output}")


if __name__ == "__main__":
    main()
