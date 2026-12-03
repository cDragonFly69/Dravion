import os
from pathlib import Path
import signal
import subprocess
import sys
import time


name, limit, *command = sys.argv[1:]
output = Path(os.environ.get("DRAVION_CHECK_OUTPUT", ".build/employee-conversations-review"))
output.mkdir(parents=True, exist_ok=True)
log_path = output / (name + ".log")
start = time.monotonic()
with log_path.open("w") as log:
    process = subprocess.Popen(command, stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
    try:
        code = process.wait(timeout=int(limit))
    except subprocess.TimeoutExpired:
        os.killpg(process.pid, signal.SIGKILL)
        process.wait()
        code = 124
    except KeyboardInterrupt:
        os.killpg(process.pid, signal.SIGKILL)
        process.wait()
        code = 130
summary = f"EXIT={code}; ELAPSED={time.monotonic() - start:.2f}s; LIMIT={limit}s"
with log_path.open("a") as log:
    log.write("\n" + summary + "\n")
if code:
    print(log_path.read_text()[-8000:])
print(summary)
print(f"log={log_path.resolve()}")
raise SystemExit(code)
