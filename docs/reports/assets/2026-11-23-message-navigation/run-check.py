"""Record a repeatable check with a hard timeout for its complete process group."""
import argparse
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import time

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--cwd", type=Path, required=True)
parser.add_argument("--label", required=True)
parser.add_argument("--timeout", type=int, default=60)
parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parent)
parser.add_argument("command", nargs=argparse.REMAINDER)
args = parser.parse_args()
if not re.fullmatch(r"[a-z0-9-]+", args.label) or args.timeout <= 0:
    parser.error("Use a lowercase check label and a positive timeout")
command = args.command[1:] if args.command[:1] == ["--"] else args.command
if not command:
    parser.error("A command is required")
output = args.output.resolve()
output.mkdir(parents=True, exist_ok=True)
log_path = output / (args.label + ".log")
started = time.monotonic()
timed_out = False
with log_path.open("w") as log:
    process = subprocess.Popen(command, cwd=args.cwd, stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
    try:
        code = process.wait(timeout=args.timeout)
    except subprocess.TimeoutExpired:
        timed_out = True
        os.killpg(process.pid, signal.SIGKILL)
        code = process.wait()
log = log_path.read_text()
record = {"command": command, "cwd": str(args.cwd.resolve()), "exitCode": code,
          "seconds": round(time.monotonic() - started, 3), "timedOut": timed_out,
          "hardTimeoutSeconds": args.timeout,
          "testSummaries": re.findall(r"^\s*(?:Tests|Test Files)\s+.+$", log, re.MULTILINE)}
(output / (args.label + ".json")).write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n")
print(json.dumps(record, ensure_ascii=False))
print(log[-1800:])
raise SystemExit(0 if code == 0 else 1)
