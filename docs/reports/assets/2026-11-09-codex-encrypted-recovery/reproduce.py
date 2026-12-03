#!/usr/bin/env python3
"""Reproduce the isolated native recovery checks without calling any model."""
import argparse
import json
import os
from pathlib import Path
import signal
import subprocess
import tempfile
import time


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--full", action="store_true", help="Also run all native tests (60-second hard limit).")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[4]
    desktop = root / "platforms/desktop"
    output = Path(tempfile.mkdtemp(prefix="dravion-encrypted-recovery-check-"))
    environment = dict(os.environ, DEVELOPER_DIR="/Applications/Xcode.app/Contents/Developer")
    checks = [
        ("build", desktop, ["swift", "build", "--build-tests"], None),
        ("recovery", desktop, ["swift", "test", "--skip-build", "--filter",
                              "SessionRecoveryTests|ModelFailureTests|CodexCLITests|RelayCodexTests"], 60),
        ("repository", root, ["npm", "run", "verify"], 60),
    ]
    if args.full:
        checks.append(("native-full", desktop, ["swift", "test", "--skip-build"], 60))
    records = []
    for name, directory, command, timeout in checks:
        started = time.monotonic()
        log = output / (name + ".log")
        with log.open("w") as stream:
            process = subprocess.Popen(command, cwd=directory, env=environment, stdout=stream,
                                       stderr=subprocess.STDOUT, start_new_session=True)
            try:
                code = process.wait(timeout=timeout)
            except subprocess.TimeoutExpired:
                os.killpg(process.pid, signal.SIGKILL)
                process.wait()
                code = 124
        record = dict(name=name, command=command, exitCode=code, timeoutSeconds=timeout,
                      seconds=round(time.monotonic() - started, 3), log=str(log))
        records.append(record)
        (output / "checks.json").write_text(json.dumps(records, indent=2) + "\n")
        print(json.dumps(record), flush=True)
        if code:
            print(f"Check failed; complete output: {log}", flush=True)
            raise SystemExit(code)
    print(f"All requested checks passed. Evidence: {output}")


if __name__ == "__main__":
    main()
