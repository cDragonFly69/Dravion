"""Run the existing isolated Electron suites against one verified macOS bundle, one window at a time."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import plistlib
import subprocess
import time

root = Path(__file__).resolve().parents[4]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--app", required=True, type=Path)
parser.add_argument("--expected", required=True, type=Path)
parser.add_argument("--output", required=True, type=Path)
parser.add_argument("suites", nargs="+", choices=["background", "conversation-tab-actions", "queue-stop", "request-usage", "panel-launcher", "right-panel"])
args = parser.parse_args()
bundle = args.app.resolve()
expected = json.loads(args.expected.read_text())


def identity():
    info = plistlib.loads((bundle / "Contents/Info.plist").read_bytes())
    resources = bundle / "Contents/Resources"
    return {"build": info["CFBundleVersion"],
            "appArchiveSHA256": hashlib.sha256((resources / "app.asar").read_bytes()).hexdigest(),
            "nativeHostSHA256": hashlib.sha256((resources / "dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost").read_bytes()).hexdigest()}


before = identity()
if any(expected.get(key) != value for key, value in before.items()):
    raise SystemExit("Bundle differs from package receipt")
subprocess.run(["codesign", "--verify", "--deep", "--strict", str(bundle)], check=True)
for suite in args.suites:
    output = args.output.resolve() / suite
    output.mkdir(parents=True, exist_ok=False)
    runner = root / "apps/desktop-client/scripts/smoke-electron.mjs"
    flag = suite
    if suite == "background":
        runner = root / "docs/reports/assets/2026-11-25-composer-background/smoke-electron-background.mjs"
        flag = "chat-bottom"
    environment = dict(os.environ, DRAVION_SMOKE_BINARY=str(bundle / "Contents/MacOS/Dravion"),
                       DRAVION_SMOKE_OUTPUT=str(output), DRAVION_WORKSPACE_FIXTURE="1")
    environment.pop("DRAVION_NATIVE_HOST", None)
    started = time.monotonic()
    with (output / "window.log").open("w") as log:
        process = subprocess.run(["node", str(runner), "--" + flag], cwd=root, env=environment,
                                 stdout=log, stderr=subprocess.STDOUT)
    result = output / "result.json"
    cleanup_path = output / "fixture-cleanup.json"
    cleanup = json.loads(cleanup_path.read_text()) if cleanup_path.exists() else {}
    unchanged = identity() == before
    passed = (process.returncode == 0 and unchanged and cleanup.get("fixtureRemoved") is True
              and result.exists() and json.loads(result.read_text()).get("result") == "passed")
    record = {**before, "suite": suite, "status": "passed" if passed else "failed",
              "seconds": round(time.monotonic() - started, 3), "exitCode": process.returncode,
              "bundleUnchanged": unchanged, "fixtureRemoved": cleanup.get("fixtureRemoved")}
    (output / "verified.json").write_text(json.dumps(record, indent=2) + "\n")
    print(json.dumps(record), flush=True)
    if not passed:
        print((output / "window.log").read_text()[-4500:])
        raise SystemExit(1)
