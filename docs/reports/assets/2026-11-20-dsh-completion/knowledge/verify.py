#!/usr/bin/env python3
"""Capture reproducible validation, enforcing a 60-second hard process-group timeout."""
import json
import os
from pathlib import Path
import signal
import subprocess
import sys
import time

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[4]
label, *command = sys.argv[1:]
if not label.replace("-", "").isalnum() or not command:
    raise SystemExit("usage: verify.py label command [args...]")
started = time.monotonic()
process = subprocess.Popen(command, cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, start_new_session=True)
timed_out = False
try:
    output, _ = process.communicate(timeout=60)
except subprocess.TimeoutExpired:
    timed_out = True
    os.killpg(process.pid, signal.SIGKILL)
    output, _ = process.communicate()
elapsed = round(time.monotonic() - started, 3)
(HERE / (label + ".txt")).write_bytes(output)
result = {"command": command, "cwd": str(ROOT), "seconds": elapsed, "hardTimeoutSeconds": 60,
          "timedOut": timed_out, "exitCode": process.returncode}
(HERE / (label + ".json")).write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
print(output.decode(errors="replace"))
print(json.dumps(result, ensure_ascii=False))
raise SystemExit(124 if timed_out else process.returncode)
