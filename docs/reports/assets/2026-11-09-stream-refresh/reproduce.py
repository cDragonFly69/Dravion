#!/usr/bin/env python3
"""Build and verify the stream-refresh fix without using personal data or model accounts."""
import argparse
import os
from pathlib import Path
import signal
import subprocess


ROOT = Path(__file__).resolve().parents[4]
DESKTOP = ROOT / "platforms/desktop"
ENVIRONMENT = dict(os.environ, DEVELOPER_DIR="/Applications/Xcode.app/Contents/Developer")
TARGETS = "WorkforceTests|PersonalAssistantTests|TaskChatTests|WorkforceProgressTests|RelayFollowBottomTests"


def run(command, directory, timeout=None):
    print("Running:", " ".join(command), flush=True)
    process = subprocess.Popen(command, cwd=directory, env=ENVIRONMENT, start_new_session=True)
    try:
        code = process.wait(timeout=timeout)
    except subprocess.TimeoutExpired:
        os.killpg(process.pid, signal.SIGKILL)
        process.wait()
        raise SystemExit("Tests exceeded the 60-second process-group limit.")
    if code:
        raise SystemExit(code)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--full", action="store_true", help="Run all native tests instead of the related suites.")
    args = parser.parse_args()
    run(["swift", "build", "--build-tests"], DESKTOP)
    tests = ["swift", "test", "--skip-build"]
    if not args.full:
        tests += ["--filter", TARGETS]
    run(tests, DESKTOP, timeout=60)
    run(["npm", "run", "verify"], ROOT, timeout=60)


if __name__ == "__main__":
    main()
