#!/usr/bin/env python3
"""Rebuild and rerun the R81 native regression groups without calling any model."""
import os
from pathlib import Path
import signal
import subprocess


ROOT = Path(__file__).resolve().parents[4]
DESKTOP = ROOT / "platforms/desktop"
ENVIRONMENT = dict(os.environ, DEVELOPER_DIR="/Applications/Xcode.app/Contents/Developer")
FILTER = "|".join([
    "WorkRoutingTests", "CapabilityHostTests", "CapabilityRecoveryTests",
    "EvaluationScoreTests", "EvaluationSandboxTests", "BenchmarkVerifierTests",
    "BenchmarkCatalogTests", "StepGuidanceTests", "CodexCLITests",
    "RelayCodexTests", "ExecutorBinaryIdentityTests", "ClaudeUsageTests",
    "RelayTokenUsageTests", "MessageUsageTests", "cacheCountersUseDisjointBuckets",
])


def main():
    subprocess.run(["swift", "build", "--build-tests"], cwd=DESKTOP, env=ENVIRONMENT, check=True)
    log = DESKTOP / ".build/capability-recheck.log"
    with log.open("w") as output:
        process = subprocess.Popen(
            ["swift", "test", "--skip-build", "--filter", FILTER],
            cwd=DESKTOP, env=ENVIRONMENT, stdout=output,
            stderr=subprocess.STDOUT, start_new_session=True,
        )
        try:
            code = process.wait(timeout=60)
        except subprocess.TimeoutExpired:
            os.killpg(process.pid, signal.SIGKILL)
            process.wait()
            output.write("\nHARD TIMEOUT: 60 seconds\n")
            code = 124
    print("\n".join(log.read_text().splitlines()[-30:]))
    print(f"Test exit: {code}. Log: {log}")
    raise SystemExit(code)


if __name__ == "__main__":
    main()
