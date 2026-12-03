"""Reproduce R80's isolated checks without installing an app or calling real models."""

from pathlib import Path
import json
import os
import signal
import subprocess
import tempfile
import time


REPOSITORY = Path(__file__).resolve().parents[4]
DESKTOP = REPOSITORY / "platforms/desktop"
TEST_TIMEOUT_SECONDS = 60
FILTERS = {
    "targeted": "ConversationRoutingTests|EmployeePauseTests|RelayConversationQueuePresentationTests|CapabilityDiscoveryTests|TaskChatTests|AssistantInboxTests|QueueTests|RelayConversationSwitchTests|RelayInputHistoryKeysTests|RelayFollowBottomTests|SessionRecoveryTests|PersonalAssistantTests",
    "scheduler": "ScenarioTests|ParallelWorkspaceTests|ParallelSchedulerTests|DutyTests",
}


def run_check(name, command, directory, environment, output, timeout=None):
    log = output / (name + ".log")
    started = time.monotonic()
    timed_out = False
    with log.open("w") as stream:
        process = subprocess.Popen(
            command, cwd=directory, env=environment, stdout=stream,
            stderr=subprocess.STDOUT, start_new_session=True,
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
        "timeoutSeconds": timeout, "timedOut": timed_out, "log": str(log),
    }
    (output / (name + "-result.json")).write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps({"check": name, **result}), flush=True)
    if timed_out or code != 0:
        raise SystemExit(f"{name} failed; inspect {log}")


def main():
    if not (REPOSITORY / "package.json").is_file():
        raise SystemExit("Run this script from its original location in the Dravion repository.")
    environment = dict(os.environ)
    environment.setdefault("DEVELOPER_DIR", "/Applications/Xcode.app/Contents/Developer")
    output = Path(tempfile.mkdtemp(prefix="dravion-r80-recheck-"))
    print(f"Verification output: {output}", flush=True)
    run_check("build", ["swift", "build", "--build-tests"], DESKTOP, environment, output)
    for name, test_filter in FILTERS.items():
        run_check(name, ["swift", "test", "--skip-build", "--filter", test_filter],
                  DESKTOP, environment, output, TEST_TIMEOUT_SECONDS)
    run_check("repository", ["npm", "run", "verify"], REPOSITORY,
              environment, output, TEST_TIMEOUT_SECONDS)


if __name__ == "__main__":
    main()
