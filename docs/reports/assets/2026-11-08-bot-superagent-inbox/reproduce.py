#!/usr/bin/env python3
"""Rebuild once, then verify in groups with an unchanged 60-second process-group limit."""
import os
from pathlib import Path
import signal
import subprocess
import tempfile


ROOT = Path(__file__).resolve().parents[4]
DESKTOP = ROOT / "platforms/desktop"
ENV = dict(os.environ, DEVELOPER_DIR="/Applications/Xcode.app/Contents/Developer")
LOGS = Path(tempfile.mkdtemp(prefix="dravion-bot-inbox-checks-"))


def run(name, command, cwd, limit=60):
    with (LOGS / (name + ".log")).open("w") as output:
        process = subprocess.Popen(command, cwd=cwd, env=ENV, stdout=output,
                                   stderr=subprocess.STDOUT, start_new_session=True)
        try:
            code = process.wait(timeout=limit)
        except subprocess.TimeoutExpired:
            os.killpg(process.pid, signal.SIGKILL)
            process.wait()
            code = 124
    print(f"{name}: exit {code}; {LOGS / (name + '.log')}", flush=True)
    if code:
        raise SystemExit(code)


run("build", ["swift", "build", "--build-tests"], DESKTOP, limit=None)
run("targeted", ["swift", "test", "--skip-build", "--filter",
                 "AssistantInboxTests|PersonalAssistantTests|TaskChatTests|idleTimeoutSparesBusyProcessesAndStopsSilentOnes"], DESKTOP)
run("native-core", ["swift", "test", "--skip-build", "--filter", r"RelayCoreTests\.RelayCoreTests/"], DESKTOP)
run("native-codex", ["swift", "test", "--skip-build", "--filter", r"RelayCoreTests\.RelayCodexTests/"], DESKTOP)
run("native-other", ["swift", "test", "--skip-build", "--skip", r"RelayCoreTests\.(RelayCoreTests|RelayCodexTests)/"], DESKTOP)
run("repository", ["npm", "run", "verify"], ROOT)
