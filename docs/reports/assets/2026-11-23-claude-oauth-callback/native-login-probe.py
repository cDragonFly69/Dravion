"""Inspect the installed CLI's authorization interface without visiting or authorizing an account."""
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import tempfile
from urllib.parse import parse_qs, urlsplit

binary = "/opt/homebrew/bin/claude"
records = []
with tempfile.TemporaryDirectory(prefix="dravion-native-oauth-probe-") as temporary:
    root = Path(temporary).resolve()
    home = root / "home"
    home.mkdir(mode=0o700)
    for closed_input in (True, False):
        config = root / ("closed-input" if closed_input else "open-input")
        config.mkdir(mode=0o700)
        environment = {"HOME": str(home), "PATH": os.environ["PATH"], "CLAUDE_CONFIG_DIR": str(config),
                       "BROWSER": "/usr/bin/true", "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1", "DISABLE_AUTOUPDATER": "1"}
        process = subprocess.Popen([binary, "auth", "login", "--claudeai"], cwd=config, env=environment,
                                   stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                   text=True, start_new_session=True)
        if closed_input:
            process.stdin.close()
            process.stdin = None
        try:
            process.wait(timeout=4)
            awaiting_callback = False
        except subprocess.TimeoutExpired:
            awaiting_callback = True
        finally:
            if process.poll() is None:
                os.killpg(process.pid, signal.SIGTERM)
                try:
                    process.wait(timeout=2)
                except subprocess.TimeoutExpired:
                    os.killpg(process.pid, signal.SIGKILL)
                    process.wait(timeout=2)
        stdout, stderr = process.communicate(timeout=2)
        links = []
        for raw in re.findall(r'https://[^\s<>"\x1b]+', stdout):
            url = urlsplit(raw)
            query = parse_qs(url.query)
            links.append({"origin": url.scheme + "://" + url.netloc, "path": url.path,
                          "redirectURI": query.get("redirect_uri", []), "parameterNames": list(query)})
        config_file = config / ".claude.json"
        account_written = bool(json.loads(config_file.read_text()).get("oauthAccount")) if config_file.exists() else False
        records.append({"stdin": "closed" if closed_input else "open", "awaitingCallbackAfterFourSeconds": awaiting_callback,
                        "exitCodeAfterProbeCancellation": process.returncode, "authorizationLinkMetadata": links,
                        "oauthAccountWritten": account_written, "stderrBytes": len(stderr.encode())})
version = subprocess.run([binary, "--version"], capture_output=True, text=True, timeout=8, check=True).stdout.strip()
result = {"cliVersion": version, "realAuthentication": False, "browserCommand": "/usr/bin/true", "records": records}
Path(__file__).with_suffix(".json").write_text(json.dumps(result, indent=2) + "\n")
print(json.dumps(result))
