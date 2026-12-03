"""Capture only model/effort metadata from the installed CLI against an isolated loopback API."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

output = Path(__file__).resolve().parent
requests = []

class API(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        if self.path.split("?")[0] != "/v1/messages":
            self.send_response(404); self.end_headers(); return
        requests.append({"model": body.get("model"), "effort": body.get("output_config", {}).get("effort"), "thinking": body.get("thinking")})
        message = {"id": "msg_fixture", "type": "message", "role": "assistant", "model": "deepseek-flash", "content": [], "stop_reason": None,
                   "stop_sequence": None, "usage": {"input_tokens": 1, "output_tokens": 1}}
        events = [("message_start", {"message": message}),
                  ("content_block_start", {"index": 0, "content_block": {"type": "text", "text": ""}}),
                  ("content_block_delta", {"index": 0, "delta": {"type": "text_delta", "text": "fixture reply"}}),
                  ("content_block_stop", {"index": 0}),
                  ("message_delta", {"delta": {"stop_reason": "end_turn", "stop_sequence": None}, "usage": {"output_tokens": 1}}),
                  ("message_stop", {})]
        data = "".join("event: " + name + "\ndata: " + json.dumps({"type": name, **value}) + "\n\n" for name, value in events).encode()
        self.send_response(200); self.send_header("Content-Type", "text/event-stream"); self.send_header("Content-Length", str(len(data)))
        self.end_headers(); self.wfile.write(data)

server = ThreadingHTTPServer(("127.0.0.1", 0), API)
thread = threading.Thread(target=server.serve_forever, daemon=True); thread.start()
binary = shutil.which("claude")
assert binary
results = []
try:
    with tempfile.TemporaryDirectory(prefix="dravion-claude-effort-") as temporary:
        env = {"PATH": os.environ["PATH"], "HOME": temporary, "TMPDIR": temporary, "CLAUDE_CONFIG_DIR": temporary,
               "ANTHROPIC_BASE_URL": "http://127.0.0.1:" + str(server.server_port), "ANTHROPIC_API_KEY": "fixture-not-a-real-key",
               "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1", "DISABLE_AUTOUPDATER": "1", "DISABLE_TELEMETRY": "1", "DISABLE_ERROR_REPORTING": "1"}
        version = subprocess.check_output([binary, "--version"], env=env, text=True, timeout=5).strip()
        for effort in ["low", "high", "max"]:
            start = len(requests)
            result = subprocess.run([binary, "-p", "fixture", "--model", "deepseek-flash", "--effort", effort,
                                     "--tools", "", "--strict-mcp-config", "--mcp-config", '{"mcpServers":{}}',
                                     "--setting-sources", "", "--no-session-persistence", "--output-format", "json"],
                                    cwd=temporary, env={**env, "CLAUDE_CODE_EFFORT_LEVEL": effort}, capture_output=True, text=True, timeout=15)
            observed = requests[start:]
            results.append({"requested": effort, "exitCode": result.returncode, "requests": observed})
            assert result.returncode == 0 and observed and all(item["effort"] == effort for item in observed), json.dumps(results)
finally:
    server.shutdown(); server.server_close(); thread.join()
    (output / "claude-wire.json").write_text(json.dumps({"cli": binary, "version": version, "results": results,
        "realInferenceCalls": 0, "temporaryHomeRemoved": not Path(temporary).exists(), "loopbackServerClosed": True}, indent=2) + "\n")
print(json.dumps(results))
