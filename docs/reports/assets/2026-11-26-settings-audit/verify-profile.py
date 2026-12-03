from pathlib import Path
import datetime
import json
import os
import signal
import subprocess
import sys
import time

ASSETS = Path(__file__).resolve().parent
ROOT = ASSETS.parents[3]
DEADLINE_SECONDS = 60


def verify(name: str, command: list[str]) -> int:
    started = datetime.datetime.now(datetime.timezone.utc).isoformat()
    start = time.monotonic()
    process = subprocess.Popen(command, cwd=ROOT, stdout=subprocess.PIPE,
                               stderr=subprocess.STDOUT, text=True, start_new_session=True)
    timed_out = False
    try:
        output, _ = process.communicate(timeout=DEADLINE_SECONDS)
    except subprocess.TimeoutExpired:
        timed_out = True
        os.killpg(process.pid, signal.SIGKILL)
        output, _ = process.communicate()
    receipt = {"command": command, "startedAt": started,
               "elapsedSeconds": round(time.monotonic() - start, 3),
               "timeoutSeconds": DEADLINE_SECONDS, "timedOut": timed_out,
               "exitCode": process.returncode}
    (ASSETS / f"{name}.txt").write_text(output)
    (ASSETS / f"{name}.json").write_text(json.dumps(receipt, indent=2) + "\n")
    print(output)
    print(json.dumps(receipt))
    return process.returncode


tests = verify("profile-tests", ["node", "node_modules/vitest/vitest.mjs", "run", "--config",
                               "docs/reports/assets/2026-11-26-settings-audit/profile.vitest.config.mts"])
if tests:
    sys.exit(tests)
sys.exit(verify("profile-typecheck", ["npm", "run", "typecheck", "-w", "@dravion/desktop-client"]))
