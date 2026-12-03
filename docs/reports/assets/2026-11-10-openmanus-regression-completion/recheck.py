"""Reproduce the completed regression checks with isolated fixtures and no model calls."""

import hashlib
import json
import os
from pathlib import Path
import signal
import subprocess
import tempfile
import time


REPOSITORY = Path(__file__).resolve().parents[4]
DESKTOP = REPOSITORY / "platforms/desktop"
TEST_TIMEOUT_SECONDS = 60
TARGETED = (
    "StepGuidance|ConversationRoutingTests|SessionRecoveryTests|"
    "RelayNotchPlacementTests|EmployeeSkillsTests|FileLockLifetimeTests"
)


def source_inputs():
    paths = {DESKTOP / "Package.swift"}
    for directory in ["Sources", "Tests", "Smoke", "Helpers", "Crash", "Widget/Shared"]:
        paths.update((DESKTOP / directory).rglob("*.swift"))
    return {
        str(path.relative_to(REPOSITORY)): hashlib.sha256(path.read_bytes()).hexdigest()
        for path in sorted(paths)
    }


def run_check(name, command, directory, environment, output, timeout=None):
    log = output / (name + ".log")
    started = time.monotonic()
    timed_out = False
    with log.open("w") as stream:
        process = subprocess.Popen(
            command, cwd=directory, env=environment,
            stdout=stream, stderr=subprocess.STDOUT, start_new_session=True,
        )
        try:
            code = process.wait(timeout=timeout)
        except subprocess.TimeoutExpired:
            timed_out = True
            os.killpg(process.pid, signal.SIGKILL)
            code = process.wait()
    result = {
        "command": command, "exitCode": code,
        "seconds": round(time.monotonic() - started, 3),
        "hardTimeoutSeconds": timeout, "timedOut": timed_out,
        "log": str(log),
    }
    (output / (name + ".json")).write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps({"check": name, **result}), flush=True)
    return code == 0 and not timed_out


def check_sources(expected, name, output):
    current = source_inputs()
    changed = sorted(path for path in expected.keys() | current.keys()
                     if expected.get(path) != current.get(path))
    result = {"inputCount": len(expected), "changed": changed}
    (output / (name + ".json")).write_text(json.dumps(result, indent=2) + "\n")
    if changed:
        print("Source inputs changed during verification: " + ", ".join(changed), flush=True)
    return not changed


def main():
    if not (REPOSITORY / "package.json").is_file():
        raise SystemExit("Keep this script in its original Dravion repository location.")
    environment = dict(os.environ)
    environment.setdefault("DEVELOPER_DIR", "/Applications/Xcode.app/Contents/Developer")
    output = Path(tempfile.mkdtemp(prefix="dravion-regression-recheck-"))
    print(f"Verification output: {output}", flush=True)
    inputs = source_inputs()
    (output / "source-inputs.json").write_text(json.dumps(inputs, indent=2) + "\n")
    if not run_check("native-build", ["swift", "build", "--build-tests"], DESKTOP, environment, output):
        raise SystemExit(1)
    if not check_sources(inputs, "build-source-check", output):
        raise SystemExit(1)
    checks = []
    for name, command, directory in [
        ("native-targeted", ["swift", "test", "--skip-build", "--filter", TARGETED], DESKTOP),
        ("native-full", ["swift", "test", "--skip-build"], DESKTOP),
        ("repository-verify", ["npm", "run", "verify"], REPOSITORY),
    ]:
        checks.append(run_check(name, command, directory, environment, output, TEST_TIMEOUT_SECONDS))
    checks.append(check_sources(inputs, "validation-source-check", output))
    raise SystemExit(0 if all(checks) else 1)


if __name__ == "__main__":
    main()
