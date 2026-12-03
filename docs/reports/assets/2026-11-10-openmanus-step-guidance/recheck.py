"""Reproduce isolated step-guidance checks; does not install apps or call models."""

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
FILTERS = {
    "native-targeted": "StepGuidance|WorkforceActivity|ContextBudget|CapabilityDiscovery|TurnChangesTests|RelayUserQuestionTests|cacheCountersUseDisjointBuckets|codexCollectorRequiresACompletedTurn|permissionDenialsCannotBeSuccessfulResults",
    "native-regression": "ConversationRoutingTests|EmployeePauseTests|WorkforceTests|SessionRecoveryTests|TaskChatTests|PersonalAssistantTests|AssistantInboxTests|WorkforceProgressTests|ToolActivityTests|GoalTests|RelayCodexTests",
}


def run_check(name, command, directory, environment, output, timeout=None):
    log = output / (name + ".log")
    started = time.monotonic()
    timed_out = False
    with log.open("w") as stream:
        process = subprocess.Popen(command, cwd=directory, env=environment,
                                   stdout=stream, stderr=subprocess.STDOUT,
                                   start_new_session=True)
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


def main():
    if not (REPOSITORY / "package.json").is_file():
        raise SystemExit("Keep this script in its original Dravion repository location.")
    environment = dict(os.environ)
    environment.setdefault("DEVELOPER_DIR", "/Applications/Xcode.app/Contents/Developer")
    output = Path(tempfile.mkdtemp(prefix="dravion-step-guidance-recheck-"))
    print(f"Verification output: {output}", flush=True)
    if not run_check("native-build", ["swift", "build", "--build-tests"],
                     DESKTOP, environment, output):
        raise SystemExit(1)
    checks = []
    for name, test_filter in FILTERS.items():
        checks.append(run_check(name, ["swift", "test", "--skip-build", "--filter", test_filter],
                                DESKTOP, environment, output, TEST_TIMEOUT_SECONDS))
    # Keep independent evidence when the full gate is blocked; every failed check remains a failure.
    for name, command in [
        ("repository-verify", ["npm", "run", "verify"]),
        ("typecheck", ["npm", "run", "typecheck"]),
        ("repository-tests", ["npm", "test"]),
    ]:
        checks.append(run_check(name, command, REPOSITORY, environment, output, TEST_TIMEOUT_SECONDS))
    raise SystemExit(0 if all(checks) else 1)


if __name__ == "__main__":
    main()
