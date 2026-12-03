#!/usr/bin/env python3
"""Run the existing isolated Electron acceptance suites against one selected bundle."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import time

ROOT = Path(__file__).resolve().parents[4]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--app", type=Path, required=True)
parser.add_argument("--output", type=Path, required=True)
parser.add_argument("--suites", default="workspace,long-task,plugins,tool-images,knowledge,avatars,chat-layout")
args = parser.parse_args()
suites = {
    "workspace": ("smoke-electron.mjs", "--workspace-authority"),
    "long-task": ("smoke-electron.mjs", "--long-task"),
    "plugins": ("smoke-electron.mjs", "--local-plugins"),
    "tool-images": ("smoke-electron.mjs", "--tool-images"),
    "knowledge": ("smoke-electron.mjs", "--knowledge-receipt"),
    "avatars": ("smoke-electron.mjs", "--avatar-greetings"),
    "chat-layout": ("smoke-window-lifecycle.mjs", "--chat-layout"),
}
selected = args.suites.split(",")
if len(set(selected)) != len(selected) or any(name not in suites for name in selected):
    parser.error("Choose distinct supported suites: " + ",".join(suites))
app = args.app.resolve(strict=True)
binary = app / "Contents/MacOS/Dravion"
native = app / "Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost"
if not binary.is_file() or not native.is_file():
    parser.error("The selected app is missing its main or native executable")
output = args.output.resolve()
output.mkdir(parents=True, exist_ok=False)
environment = {**os.environ, "DRAVION_WORKSPACE_FIXTURE": "1", "DRAVION_SMOKE_BINARY": str(binary),
               "DRAVION_NATIVE_HOST": str(native)}
results = []
for name in selected:
    destination = output / name
    destination.mkdir()
    script, flag = suites[name]
    command = ["node", str(ROOT / "apps/desktop-client/scripts" / script), flag]
    started = time.monotonic()
    # Each existing runner owns a 60-second deadline and its fixture/browser cleanup.
    with (destination / "runner.log").open("w") as log:
        result = subprocess.run(command, cwd=ROOT, env={**environment, "DRAVION_SMOKE_OUTPUT": str(destination)},
                                stdout=log, stderr=subprocess.STDOUT)
    record = {"suite": name, "command": command, "exitCode": result.returncode,
              "seconds": round(time.monotonic() - started, 3)}
    results.append(record)
    (output / "summary.json").write_text(json.dumps({"app": str(app), "status": "running", "results": results}, indent=2) + "\n")
    print(json.dumps(record), flush=True)
    if result.returncode:
        print((destination / "runner.log").read_text()[-5000:], flush=True)
passed = all(record["exitCode"] == 0 for record in results)
(output / "summary.json").write_text(json.dumps({"app": str(app), "status": "passed" if passed else "failed", "results": results}, indent=2) + "\n")
raise SystemExit(0 if passed else 1)
