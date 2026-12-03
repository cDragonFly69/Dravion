"""Compare native CLI request shapes with synthetic tools; no live model or credentials."""

import argparse
from contextlib import ExitStack
import http.server
import json
import os
import queue
import re
import signal
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path


def serve_tools():
    for line in sys.stdin:
        request = json.loads(line)
        if "id" not in request:
            continue
        method = request["method"]
        if method == "initialize":
            result = {
                "protocolVersion": request["params"]["protocolVersion"],
                "serverInfo": {"name": "synthetic-context-probe", "version": "1"},
                "capabilities": {"tools": {}},
            }
        elif method == "tools/list":
            result = {
                "tools": [
                    {
                        "name": f"synthetic_action_{i}",
                        "description": "Synthetic fixture, not a real tool. " * 30,
                        "inputSchema": {
                            "type": "object",
                            "properties": {"value": {"type": "string"}},
                            "required": ["value"],
                        },
                    }
                    for i in range(48)
                ]
            }
            Path(sys.argv[sys.argv.index("--tool-result") + 1]).write_text(
                json.dumps({"toolsListed": len(result["tools"])})
            )
        elif method == "tools/call":
            raise RuntimeError("The request capture must never execute a tool")
        else:
            result = {}
        print(json.dumps({"jsonrpc": "2.0", "id": request["id"], "result": result}), flush=True)


def request_shape(payload):
    tools = payload.get("tools", [])
    functions = []

    def visit(value, deferred=False):
        if isinstance(value, list):
            for child in value:
                visit(child, deferred)
        elif isinstance(value, dict):
            deferred = deferred or value.get("defer_loading", False)
            if value.get("type") == "function" and isinstance(value.get("name"), str):
                functions.append((value["name"], deferred))
            for child in value.values():
                if isinstance(child, (dict, list)):
                    visit(child, deferred)

    visit(tools)
    encoded_input = json.dumps(payload.get("input", []))
    return {
        "topLevelFields": sorted(payload),
        "toolTypes": [tool.get("type") for tool in tools],
        "toolsJsonBytes": len(json.dumps(tools).encode()),
        "functionCountIncludingNamespaces": len(functions),
        "eagerSyntheticTools": sum(
            "synthetic_action_" in name and not deferred for name, deferred in functions
        ),
        "deferredSyntheticTools": sum(
            "synthetic_action_" in name and deferred for name, deferred in functions
        ),
        "inputJsonBytes": len(encoded_input.encode()),
        "inputSyntheticToolNames": len(set(re.findall(r"synthetic_action_\d+", encoded_input))),
        "inputSyntheticDescriptionOccurrences": encoded_input.count("Synthetic fixture, not a real tool."),
        "inputMessageRoles": [item.get("role", item.get("type")) for item in payload.get("input", [])],
        "totalRequestJsonBytes": len(json.dumps(payload).encode()),
        "instructionsCharacters": len(payload.get("instructions", "")),
    }


def stop_process_group(child):
    try:
        os.killpg(child.pid, signal.SIGTERM)
    except ProcessLookupError:
        return
    try:
        child.wait(timeout=3)
    except subprocess.TimeoutExpired:
        os.killpg(child.pid, signal.SIGKILL)
        child.wait(timeout=3)


def capture(binary, catalog, model, mode):
    captured = queue.Queue()

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_POST(self):
            payload = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            captured.put({"path": self.path, **request_shape(payload)})
            self.send_response(503)
            self.end_headers()
            self.wfile.write(b'{"error":{"message":"synthetic capture complete"}}')

        def log_message(self, *_args):
            pass

    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    serving = threading.Thread(target=server.serve_forever, daemon=True)
    serving.start()
    child = None
    notifications = []
    windows = []
    diagnostics = []
    try:
        with tempfile.TemporaryDirectory(prefix="dravion-context-metadata-") as temporary, ExitStack() as processes:
            home = Path(temporary)
            codex_home = home / ".codex"
            codex_home.mkdir()
            selected_catalog = home / "models.json"
            tool_result = home / "tool-result.json"
            selected_catalog.write_text(json.dumps({"models": catalog}))
            (codex_home / "config.toml").write_text(
                f'model = {json.dumps(model)}\n'
                f'model_catalog_json = {json.dumps(str(selected_catalog))}\n'
                'model_provider = "probe"\n'
                'cli_auth_credentials_store = "file"\n'
                '[model_providers.probe]\nname = "Synthetic loopback"\n'
                f'base_url = "http://127.0.0.1:{server.server_port}/v1"\n'
                'wire_api = "responses"\nenv_key = "PROBE_KEY"\n'
                'requires_openai_auth = false\nsupports_websockets = false\n'
                'request_max_retries = 0\nstream_max_retries = 0\n'
                '[mcp_servers.synthetic]\n'
                f'command = {json.dumps(sys.executable)}\n'
                f'args = {json.dumps([str(Path(__file__).resolve()), "--serve-tools", "--tool-result", str(tool_result)])}\n'
            )
            policy = home / "network.sb"
            policy.write_text(
                '(version 1)\n(allow default)\n(deny network*)\n'
                '(allow network-outbound (remote ip "localhost:*"))\n'
            )
            env = {
                "HOME": str(home), "CODEX_HOME": str(codex_home), "TMPDIR": str(home),
                "PATH": os.environ["PATH"], "PROBE_KEY": "synthetic-no-real-credentials",
                "ORCA_BACKGROUND_LAUNCH": "1", "RUST_LOG": "error",
            }
            child = subprocess.Popen(
                ["/usr/bin/sandbox-exec", "-f", str(policy), str(binary), "app-server"],
                cwd=home, env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                stderr=subprocess.PIPE, text=True, start_new_session=True,
            )
            processes.callback(stop_process_group, child)
            messages = queue.Queue()

            def read_messages():
                for line in child.stdout:
                    response = json.loads(line)
                    if response.get("method") == "warning":
                        notifications.append(response["params"].get("message", ""))
                    event = response.get("params", {}).get("msg", {})
                    if event.get("type") == "task_started":
                        windows.append(event.get("model_context_window"))
                    messages.put(response)

            threading.Thread(target=read_messages, daemon=True).start()
            def read_diagnostics():
                for line in child.stderr:
                    diagnostics.append(line.rstrip())

            threading.Thread(target=read_diagnostics, daemon=True).start()
            request_id = 0

            def rpc(method, params):
                nonlocal request_id
                request_id += 1
                child.stdin.write(json.dumps({"id": request_id, "method": method, "params": params}) + "\n")
                child.stdin.flush()
                deadline = time.monotonic() + 12
                while time.monotonic() < deadline:
                    try:
                        response = messages.get(timeout=min(0.5, max(0.01, deadline - time.monotonic())))
                    except queue.Empty:
                        if child.poll() is not None:
                            raise RuntimeError(f"{method}: CLI exited {child.returncode}: {diagnostics[-10:]}")
                        continue
                    if response.get("id") == request_id:
                        if "error" in response:
                            raise RuntimeError(response["error"])
                        return response["result"]
                raise TimeoutError(f"{method}: no RPC response; diagnostics={diagnostics[-10:]}")

            rpc("initialize", {"clientInfo": {"name": "dravion_metadata_probe", "version": "1"}, "capabilities": {"experimentalApi": True}})
            child.stdin.write('{"method":"initialized","params":{}}\n')
            child.stdin.flush()
            thread = rpc("thread/start", {"model": model, "cwd": str(home), "approvalPolicy": "never", "sandbox": "read-only"})
            rpc("turn/start", {"threadId": thread["thread"]["id"], "input": [{"type": "text", "text": "Synthetic request capture only."}]})
            result = captured.get(timeout=12)
            for rollout in (codex_home / "sessions").rglob("*.jsonl"):
                for line in rollout.open():
                    event = json.loads(line)
                    payload = event.get("payload", {})
                    if event.get("type") == "event_msg" and payload.get("type") == "task_started":
                        windows.append(payload.get("model_context_window"))
            tools_listed = json.loads(tool_result.read_text())["toolsListed"]
            if tools_listed != 48:
                raise AssertionError(f"Expected 48 tools; MCP served {tools_listed}")
            result.update(mode=mode, mcpToolsListed=tools_listed, reportedContextWindows=sorted(set(windows)), missingMetadataWarning=any("Model metadata" in text for text in notifications))
            return result
    finally:
        server.shutdown()
        server.server_close()
        serving.join(timeout=2)


if __name__ == "__main__":
    if "--serve-tools" in sys.argv:
        serve_tools()
    else:
        parser = argparse.ArgumentParser(description=__doc__)
        parser.add_argument("--cli", type=Path, required=True)
        parser.add_argument("--catalog", type=Path, required=True)
        parser.add_argument("--model", default="gpt-6.1-sol")
        parser.add_argument("--output", type=Path, required=True)
        args = parser.parse_args()
        if sys.platform != "darwin":
            raise RuntimeError("This probe uses macOS sandbox-exec to prohibit external networking")
        catalog = json.loads(args.catalog.read_text())["models"]
        metadata = next(row for row in catalog if row["slug"] == args.model)
        unrelated = next(row for row in catalog if row["slug"] != args.model)
        results = [capture(args.cli, models, args.model, mode) for mode, models in [("missing", [unrelated]), ("matched", [unrelated, metadata])]]
        args.output.write_text(json.dumps({"syntheticOnly": True, "externalNetworkDenied": True, "realCredentialsRead": False, "modelResponseTested": False, "results": results, "cleanup": True}, indent=2) + "\n")
        print(args.output)
