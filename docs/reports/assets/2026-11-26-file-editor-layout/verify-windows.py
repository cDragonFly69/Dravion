"""Exercise one signed Dravion bundle with disposable, local-only fixture windows."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import plistlib
import subprocess
import time

ROOT = Path(__file__).resolve().parents[4]
SCRIPTS = ROOT / "apps/desktop-client/scripts"
LIFECYCLE = {"workspace-files", "message-files"}
SUITES = ("workspace-files", "conversation-welcome", "message-files", "conversation-questions", "conversation-tabs", "group-delete")
GROUP_DELETE_REPORT = ROOT / "docs/reports/assets/2026-11-26-group-chat-deletion"


def read(path):
    return json.loads(path.read_text())


def identity(app):
    info = plistlib.loads((app / "Contents/Info.plist").read_bytes())
    resources = app / "Contents/Resources"
    def digest(path):
        with path.open("rb") as stream:
            return hashlib.file_digest(stream, "sha256").hexdigest()
    return {"build": info["CFBundleVersion"], "bundleID": info["CFBundleIdentifier"],
            "appArchiveSHA256": digest(resources / "app.asar"),
            "nativeHostSHA256": digest(resources / "dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost")}


def verify_suite(suite, app, output, before, expect_group_delete_unsupported=False):
    directory = output / suite
    directory.mkdir(exist_ok=False)
    runner = "smoke-window-lifecycle.mjs" if suite in LIFECYCLE else "smoke-electron.mjs"
    command = ["node", str(SCRIPTS / runner), "--" + suite]
    if suite == "group-delete" and expect_group_delete_unsupported:
        command.append("--expect-group-delete-unsupported")
    env = {key: value for key, value in os.environ.items() if not key.startswith("DRAVION_")}
    env.update(DRAVION_SMOKE_BINARY=str(app / "Contents/MacOS/Dravion"), DRAVION_SMOKE_OUTPUT=str(directory),
               DRAVION_FIXTURE="1", DRAVION_WORKSPACE_FIXTURE="1")
    started = time.monotonic()
    with (directory / "window.log").open("w") as log:
        result = subprocess.run(command, cwd=ROOT, env=env, stdout=log, stderr=subprocess.STDOUT)
    receipt = read(directory / "result.json") if (directory / "result.json").is_file() else {}
    if suite in LIFECYCLE:
        cleanup = receipt.get("cleanup", {})
        passed = receipt.get("passed") is True
        removed = cleanup.get("removedFixture") is True and not Path(cleanup["fixtureRoot"]).exists()
        if suite == "message-files":
            removed = removed and bool(cleanup.get("removedMessageFileFixture")) and not Path(cleanup["removedMessageFileFixture"]).exists()
        exit_status = cleanup.get("exit")
    else:
        cleanup_file = directory / "fixture-cleanup.json"
        cleanup = read(cleanup_file) if cleanup_file.is_file() else {}
        passed = receipt.get("result") == "passed" and receipt.get("suite") == suite
        removed = cleanup.get("fixtureRemoved") is True and cleanup.get("businessDataRemoved") is True and not Path(cleanup["fixtureDirectory"]).exists()
        exit_status = cleanup.get("exitResult")
    unchanged = identity(app) == before
    passed = (result.returncode == 0 and passed and removed and cleanup.get("graceful") is True and exit_status == {"code": 0, "signal": None}
              and receipt.get("fixture") is True and receipt.get("packaged") is True and receipt.get("usedRealModel") is False and unchanged)
    row = {"suite": suite, "passed": passed, "seconds": round(time.monotonic() - started, 2), "command": command, "exitCode": result.returncode,
           "normalExit": exit_status, "fixtureRemoved": removed, "bundleUnchanged": unchanged, "checks": receipt.get("checks", [])}
    if suite == "group-delete":
        group_receipt = directory / "group-delete.json"
        recorded = read(group_receipt) if group_receipt.is_file() else {}
        expected_result = "expected-unsupported" if expect_group_delete_unsupported else "passed"
        status = recorded.get("deleteResponse", {}).get("status", 0)
        row["expectedUnsupported"] = expect_group_delete_unsupported
        row["deleteStatus"] = status
        row["passed"] = (passed and recorded.get("result") == expected_result
                         and (status == 501 if expect_group_delete_unsupported else 200 <= status < 300))
    print(json.dumps({k: row[k] for k in ("suite", "passed", "seconds", "exitCode")}), flush=True)
    if not row["passed"]:
        print((directory / "window.log").read_text(errors="replace")[-2000:], flush=True)
    return row


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for option in ("app", "expected", "output"):
        parser.add_argument("--" + option, required=True, type=Path)
    parser.add_argument("--expect-group-delete-unsupported", action="store_true")
    parser.add_argument("suites", choices=SUITES, nargs="+")
    args = parser.parse_args()
    if args.expect_group_delete_unsupported and args.suites != ["group-delete"]:
        parser.error("Unsupported mode is only available for the standalone group-delete suite")
    app = args.app.resolve()
    if app.name != "Dravion.app" or not (app == Path("/Applications/Dravion.app") or app.is_relative_to(ROOT / ".build")):
        parser.error("Choose the installed application or a candidate in the repository build directory")
    before, expected = identity(app), read(args.expected)
    if before["bundleID"] != "ai.dravion.desktop.universal" or any(expected.get(k) != v for k, v in before.items()):
        parser.error("Bundle identity differs from its build receipt")
    subprocess.run(["codesign", "--verify", "--deep", "--strict", str(app)], check=True)
    output = args.output.resolve()
    if "group-delete" in args.suites and not (output.is_relative_to(GROUP_DELETE_REPORT)
                                                or output.is_relative_to(Path("/private/tmp"))):
        parser.error("Group-delete evidence must be written under its report assets or /private/tmp")
    output.mkdir(parents=True, exist_ok=False)
    results = [verify_suite(suite, app, output, before, args.expect_group_delete_unsupported) for suite in args.suites]
    evidence = {**before, "bundle": str(app), "signed": True, "results": results, "passed": all(row["passed"] for row in results)}
    (output / "verified.json").write_text(json.dumps(evidence, ensure_ascii=False, indent=2) + "\n")
    raise SystemExit(0 if evidence["passed"] else 1)
