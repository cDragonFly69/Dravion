"""Recheck lock ownership and the original concurrent regression without installing apps."""

import os
from pathlib import Path
import runpy
import tempfile


REPOSITORY = Path(__file__).resolve().parents[4]
DESKTOP = REPOSITORY / "platforms/desktop"
TEST_TIMEOUT_SECONDS = 60
FILTERS = {
    "native-lock-regression": (
        "FileLockLifetimeTests|KnowledgeTests|MediaTests|ReceiptBatchTests|ProcessIsolationTests"
    ),
    "native-original-combination": (
        "StepGuidance|WorkforceActivity|ContextBudget|CapabilityDiscovery|"
        "ConversationRoutingTests|EmployeePauseTests|WorkforceTests|"
        "SessionRecoveryTests|TaskChatTests|PersonalAssistantTests|"
        "AssistantInboxTests|WorkforceProgressTests|ToolActivityTests|GoalTests|RelayCodexTests"
    ),
}


def main():
    if not (REPOSITORY / "package.json").is_file():
        raise SystemExit("Keep this script in its original Dravion repository location.")
    # Reuse the report runner that kills the entire test process group at the hard limit.
    run_check = runpy.run_path(str(
        REPOSITORY / "docs/reports/assets/2026-11-10-openmanus-step-guidance/recheck.py"
    ))["run_check"]
    environment = dict(os.environ)
    environment.setdefault("DEVELOPER_DIR", "/Applications/Xcode.app/Contents/Developer")
    output = Path(tempfile.mkdtemp(prefix="dravion-lock-followup-recheck-"))
    print(f"Verification output: {output}", flush=True)
    checks = []
    built = run_check("native-build", ["swift", "build", "--build-tests"],
                      DESKTOP, environment, output)
    checks.append(built)
    if built:
        for name, test_filter in FILTERS.items():
            checks.append(run_check(
                name, ["swift", "test", "--skip-build", "--filter", test_filter],
                DESKTOP, environment, output, TEST_TIMEOUT_SECONDS,
            ))
        checks.append(run_check(
            "native-full-suite", ["swift", "test", "--skip-build"],
            DESKTOP, environment, output, TEST_TIMEOUT_SECONDS,
        ))
    checks.append(run_check(
        "repository-verify", ["npm", "run", "verify"],
        REPOSITORY, environment, output, TEST_TIMEOUT_SECONDS,
    ))
    raise SystemExit(0 if all(checks) else 1)


if __name__ == "__main__":
    main()
