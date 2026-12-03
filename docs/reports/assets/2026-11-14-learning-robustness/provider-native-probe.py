#!/usr/bin/env python3
"""Exercise provider metadata with real local Codex binaries, without sending turn/start.

Only synthetic session_meta JSONL is written, inside a temporary CODEX_HOME. No user
configuration, conversation, credential or database is read or copied. All children
and temporary fixtures are removed. stdout and the optional JSON report contain only
provider identifiers, method names, versions and assertions, never native diagnostics.
"""
import argparse
import datetime
import json
import os
from pathlib import Path
import queue
import signal
import subprocess
import tempfile
import threading
import time
import uuid


class Peer:
    def __init__(self, binary, home, work, launch_provider):
        self.process = subprocess.Popen(
            [binary, "-c", f'model_provider="{launch_provider}"', "--disable", "apps",
             "--disable", "plugins", "app-server", "--listen", "stdio://"],
            cwd=work, env={"PATH": os.environ.get("PATH", "/usr/bin:/bin"), "CODEX_HOME": str(home)},
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            text=True, bufsize=1, start_new_session=True)
        self.queue = queue.Queue()
        self.counter = 0
        self.methods = []
        threading.Thread(target=self.read_stdout, daemon=True).start()

    def read_stdout(self):
        for line in self.process.stdout:
            self.queue.put(line)
        self.queue.put(None)

    def rpc(self, method, params):
        self.counter += 1
        self.methods.append(method)
        self.write({"id": self.counter, "method": method, "params": params})
        deadline = time.monotonic() + 15
        while True:
            line = self.queue.get(timeout=max(0, deadline - time.monotonic()))
            if line is None:
                raise RuntimeError("peer_closed_before_response")
            response = json.loads(line)
            if response.get("id") == self.counter:
                return response

    def write(self, value):
        self.process.stdin.write(json.dumps(value) + "\n")
        self.process.stdin.flush()

    def close(self):
        self.process.stdin.close()
        try:
            self.process.wait(timeout=4)
        except subprocess.TimeoutExpired:
            os.killpg(self.process.pid, signal.SIGTERM)
            try:
                self.process.wait(timeout=4)
            except subprocess.TimeoutExpired:
                os.killpg(self.process.pid, signal.SIGKILL)
                self.process.wait(timeout=4)


def fixture(root):
    home, work = root / "home", root / "workspace"
    home.mkdir()
    work.mkdir()
    config = '\n'.join([
        'model="fixture-model"', 'model_provider="openai"', 'approval_policy="never"',
        'sandbox_mode="read-only"', '[model_providers.fixture_old]', 'name="Isolated fixture"',
        'base_url="http://127.0.0.1:9/v1"', 'wire_api="responses"', 'requires_openai_auth=false',
        '[features]', 'shell_snapshot=false', 'plugins=false', 'apps=false', ''])
    (home / "config.toml").write_text(config)
    now = datetime.datetime.now(datetime.timezone.utc)
    stamp = now.isoformat(timespec="milliseconds").replace("+00:00", "Z")
    thread_id = str(uuid.uuid4())
    folder = home / "sessions" / now.strftime("%Y/%m/%d")
    folder.mkdir(parents=True)
    rollout = folder / f'rollout-{now.strftime("%Y-%m-%dT%H-%M-%S")}-{thread_id}.jsonl'
    rollout.write_text(json.dumps({"timestamp": stamp, "type": "session_meta", "payload": {
        "id": thread_id, "timestamp": stamp, "cwd": str(work), "originator": "dravion_fixture",
        "cli_version": "0.167.0", "source": "cli", "model_provider": "fixture_old",
        "base_instructions": {"text": ""}}}) + "\n")
    return home, work, thread_id, config


CASES = [
    ("start_inherited", "openai", "thread/start", {}, "openai"),
    ("start_config", "openai", "thread/start", {"config": {"model_provider": "fixture_old"}}, "fixture_old"),
    ("start_explicit", "openai", "thread/start", {"modelProvider": "fixture_old"}, "fixture_old"),
    ("resume_inherited", "openai", "thread/resume", {}, "modelProviderMismatch"),
    ("resume_config", "openai", "thread/resume", {"config": {"model_provider": "fixture_old"}}, "modelProviderMismatch"),
    ("resume_explicit_old", "openai", "thread/resume", {"modelProvider": "fixture_old"}, "modelProviderMismatch"),
    ("resume_explicit_current", "openai", "thread/resume", {"modelProvider": "openai"}, "modelProviderMismatch"),
    ("resume_launch_original", "fixture_old", "thread/resume", {"modelProvider": "fixture_old"}, "fixture_old"),
]


def run_case(binary, case):
    name, launch, method, extra, expected = case
    with tempfile.TemporaryDirectory(prefix="dravion-provider-evidence-") as temporary:
        home, work, thread_id, original_config = fixture(Path(temporary))
        peer = Peer(binary, home, work, launch)
        try:
            initialized = peer.rpc("initialize", {"clientInfo": {"name": "dravion_provider_fixture", "version": "1"},
                                                  "capabilities": {"experimentalApi": True}})
            assert "error" not in initialized, "initialize_failed"
            peer.write({"method": "initialized", "params": {}})
            config = peer.rpc("config/read", {"cwd": str(work), "includeLayers": False})
            current = config.get("result", {}).get("config", {}).get("model_provider")
            assert current == launch, "effective_provider_mismatch"
            metadata = peer.rpc("thread/read", {"threadId": thread_id, "includeTurns": False})
            original = metadata.get("result", {}).get("thread", {}).get("modelProvider")
            assert original == "fixture_old", "metadata_provider_mismatch"
            params = {"cwd": str(work), "approvalPolicy": "never", "sandbox": "read-only", **extra}
            if method == "thread/resume":
                params.update(threadId=thread_id, excludeTurns=True)
            else:
                params.update(model="fixture-model", ephemeral=True)
            response = peer.rpc(method, params)
            observed = response.get("error", {}).get("data", {}).get("type") or response.get("result", {}).get("modelProvider")
            assert observed == expected, "unexpected_provider_result"
            same_thread = response.get("result", {}).get("thread", {}).get("id") == thread_id
            if name == "resume_launch_original":
                assert same_thread, "resumed_thread_changed"
            assert (home / "config.toml").read_text() == original_config, "config_file_changed"
            result = {"case": name, "currentProvider": current, "threadProvider": original,
                      "observed": observed, "sameThread": same_thread if method == "thread/resume" and "error" not in response else None,
                      "configUnchanged": True, "methods": peer.methods, "passed": True}
            assert "turn/start" not in peer.methods, "inference_forbidden"
        finally:
            peer.close()
        result["exitCode"] = peer.process.returncode
        assert peer.process.returncode == 0, "peer_exit_failed"
        return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--binary", action="append", required=True, help="Absolute local Codex executable; repeatable")
    parser.add_argument("--output", type=Path, help="Write the safe JSON summary")
    arguments = parser.parse_args()
    summary = {"date": datetime.datetime.now(datetime.timezone.utc).isoformat(),
               "evidence": "real binary, synthetic metadata-only fixture; no inference or employee end-to-end verification",
               "userDataRead": False, "turnStartSent": False, "binaries": []}
    for binary in arguments.binary:
        if not Path(binary).is_absolute() or not os.access(binary, os.X_OK):
            raise RuntimeError("binary_must_be_absolute_and_executable")
        version = subprocess.run([binary, "--version"], check=True, capture_output=True, text=True, timeout=15).stdout.strip()
        if not version.startswith("codex-cli ") or len(version) > 100:
            raise RuntimeError("unexpected_version_output")
        results = [run_case(binary, case) for case in CASES]
        summary["binaries"].append({"binary": binary, "version": version, "cases": results})
    output = json.dumps(summary, indent=2, ensure_ascii=False) + "\n"
    if arguments.output:
        arguments.output.write_text(output)
    print(output, end="")


if __name__ == "__main__":
    main()
