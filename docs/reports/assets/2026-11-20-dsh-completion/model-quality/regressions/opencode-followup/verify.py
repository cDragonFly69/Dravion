"""Reproducible local regressions. Build and tests have separate process budgets."""
import argparse
import datetime
import hashlib
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import sys
import time

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("phase", choices=["ts", "swift", "build", "typecheck", "github"])
parser.add_argument("label")
args = parser.parse_args()
root = Path(__file__).resolve()
while not (root / "apps/desktop-client/native/Package.swift").exists():
    root = root.parent
evidence = Path(__file__).resolve().parent
commands = {
    "ts": ["node", "../../node_modules/vitest/vitest.mjs", "run", "--config", "vitest.config.ts", "--reporter=verbose", "test/workspace-opencode-quality.live.test.ts"],
    "swift": ["swift", "test", "--package-path", "apps/desktop-client/native", "--scratch-path", "platforms/desktop/.build", "--disable-automatic-resolution", "--skip-build", "--filter", "OpenCodeTests"],
    "github": ["swift", "test", "--package-path", "apps/desktop-client/native", "--scratch-path", "platforms/desktop/.build", "--disable-automatic-resolution", "--skip-build", "--filter", "WorkspaceGitHubTests|GitHubConnectorTests"],
    "build": ["node", "apps/desktop-client/scripts/build-native.mjs", "--debug", "--tests"],
    "typecheck": ["npm", "run", "typecheck"],
}
cwd = root / "apps/desktop-client" if args.phase in ["ts", "typecheck"] else root
paths = ["apps/desktop-client/test/workspace-opencode-quality.live.test.ts", "apps/desktop-client/native/Tests/DesktopHostTests/OpenCodeTests.swift",
         *["platforms/desktop/Sources/RelayCore/" + p for p in ["OpenCode.swift", "ProcessRunner.swift", "ProcessDescendants.swift", "Providers.swift", "Executor/RelayCapabilityProfiles.swift"]]]
if args.phase == "github":
    paths += [str(p.relative_to(root)) for pattern in ["apps/desktop-client/native/Sources/DravionDesktopHost/*GitHub*.swift", "apps/desktop-client/native/Tests/DesktopHostTests/*GitHub*.swift"] for p in root.glob(pattern)]
binary = root / "platforms/desktop/.build/out/Products/Debug/DravionDesktopHost"
fingerprints = lambda: {p: hashlib.sha256((root / p).read_bytes()).hexdigest() for p in paths}
before = fingerprints()
binary_before = hashlib.sha256(binary.read_bytes()).hexdigest()
command = commands[args.phase]
budget = 600 if args.phase == "build" else 60
environment = dict(os.environ, DEVELOPER_DIR="/Applications/Xcode.app/Contents/Developer", DRAVION_DSH_DESKTOP_INTEGRATION="1", NO_COLOR="1")
started_at = datetime.datetime.now(datetime.timezone.utc).isoformat()
started = time.monotonic()
timed_out = False
with (evidence / (args.label + ".txt")).open("x") as output:
    child = subprocess.Popen(command, cwd=cwd, env=environment, stdout=output, stderr=subprocess.STDOUT, start_new_session=True)
    try:
        code = child.wait(timeout=budget)
    except subprocess.TimeoutExpired:
        timed_out = True
        os.killpg(child.pid, signal.SIGKILL)
        code = child.wait()
log = (evidence / (args.label + ".txt")).read_text()
count = None
validation = None
if args.phase in ["swift", "github"]:
    counts = re.findall(r"Test run with (\d+) tests?", log)
    count = sum(map(int, counts)) if counts else 0
    if not count or args.phase == "swift" and count != 4:
        validation = "Expected selected Swift tests did not run."
elif args.phase == "ts":
    match = re.search(r"Tests\s+(\d+) passed \((\d+)\)", log)
    count = int(match[1]) if match else 0
    if count != 4 or not match or int(match[2]) != 4:
        validation = "Expected four passing TS tests."
result = dict(command=command, cwd=str(cwd), startedAt=started_at, exitCode=code, timedOut=timed_out,
              hardTimeoutSeconds=budget, seconds=round(time.monotonic() - started, 3), testCount=count,
              validationFailure=validation, sourceBefore=before, sourceAfter=fingerprints(),
              binaryBefore=binary_before, binaryAfter=hashlib.sha256(binary.read_bytes()).hexdigest(),
              realModel=False, log=args.label + ".txt", status="passed" if code == 0 and not timed_out and not validation else "failed")
with (evidence / (args.label + ".json")).open("x") as output:
    json.dump(result, output, indent=2)
    output.write("\n")
print(json.dumps({k: result[k] for k in ["command", "status", "testCount", "seconds", "log", "validationFailure"]}), flush=True)
print(log[-16000:], flush=True)
sys.exit(0 if result["status"] == "passed" else 1)
