#!/usr/bin/env python3
"""Capture only a fresh synthetic validation command; kill its process group on timeout."""
import argparse
import json
import os
from pathlib import Path
import signal
import subprocess
import sys
import time

parser = argparse.ArgumentParser()
parser.add_argument("--label", required=True)
parser.add_argument("--cwd", required=True)
parser.add_argument("--timeout", type=int, default=60)
parser.add_argument("command", nargs=argparse.REMAINDER)
args = parser.parse_args()
if not 1 <= args.timeout <= 60:
    parser.error("timeout must be between 1 and 60 seconds")
command = args.command[1:] if args.command[:1] == ["--"] else args.command
started = time.monotonic()
process = subprocess.Popen(command, cwd=args.cwd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                           text=True, start_new_session=True)
timed_out = False
try:
    output, _ = process.communicate(timeout=args.timeout)
except subprocess.TimeoutExpired:
    timed_out = True
    os.killpg(process.pid, signal.SIGKILL)
    output, _ = process.communicate()
result = {"command": command, "cwd": args.cwd, "timeoutSeconds": args.timeout,
          "exitCode": process.returncode, "timedOut": timed_out,
          "durationSeconds": round(time.monotonic() - started, 3), "output": output}
target = Path(__file__).resolve().parent / (args.label + ".json")
target.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
print(json.dumps(result, ensure_ascii=False, indent=2))
sys.exit(124 if timed_out else process.returncode)
