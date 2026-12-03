"""Read-only delivery audit using the existing bundle, state and source verification helpers."""
import argparse
import importlib.util
import json
from pathlib import Path
import re
import socket
import subprocess

parser = argparse.ArgumentParser(description=__doc__)
for name in ["root", "release", "evidence"]:
    parser.add_argument("--" + name, type=Path, required=True)
args = parser.parse_args()
root, release, evidence = args.root.resolve(), args.release.resolve(), args.evidence.resolve()


def read(path):
    return json.loads(path.read_text())


def module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    value = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(value)
    return value


installer = module("verified_installation", root / "scripts/install-verified-macos.py")
audit = module("state_audit", root / "scripts/desktop-state-audit.py")
record, build = read(release / "installation.json"), read(release / "build.json")
assert record["status"] == "passed" and record["installedMatchesTestedPackage"]
assert all(record["preserved"].values()) and not record["appDataWrittenByInstaller"]
installed = Path(record["installedPath"])
identity = {key: build[key] for key in ["build", "appArchiveSHA256", "nativeHostSHA256"]}
installer.require_identity(installed, identity)
installer.run("codesign", "--verify", "--deep", "--strict", str(installed))
installer.require_identity(Path(record["backupPath"]), {
    "build": record["previousBuild"], "appArchiveSHA256": record["previousAppArchiveSHA256"],
    "nativeHostSHA256": record["previousNativeHostSHA256"],
})
assert not Path(record["candidatePath"]).exists()
current_path = evidence / "source-at-delivery.json"
subprocess.run(["python3", str(root / "scripts/desktop-source-fingerprint.py"), "--root", str(root), "--output", str(current_path)], check=True, timeout=60)
current, before, after = read(current_path), read(release / "source-before-build.json"), read(release / "source-after-build.json")
assert current["files"] == before["files"] == after["files"]
assert current["combined"] == build["sourceInputSHA256"]
state = audit.snapshot(installer.DATA)
assert state == record["before"] == record["after"]

fixtures, groups, ports = set(), set(), set()
for base in [evidence, release]:
    for path in base.rglob("fixture-cleanup.json"):
        value = read(path)
        fixtures.add(value["fixtureDirectory"])
        groups.add(value["pid"])
        ports.add(value["debuggingPort"])
    for path in base.rglob("result.json"):
        cleanup = read(path).get("cleanup")
        if cleanup and cleanup.get("fixtureRoot"):
            fixtures.add(cleanup["fixtureRoot"])
            groups.add(cleanup["processGroup"])
    for path in base.rglob("electron.log"):
        ports.update(int(port) for port in re.findall(r"(?:DevTools|Debugger) listening on ws://127\.0\.0\.1:(\d+)/", path.read_text()))
processes = []
for line in installer.run("ps", "-axo", "pid=,pgid=,command=", timeout=10).splitlines():
    parts = line.strip().split(None, 2)
    if len(parts) == 3:
        processes.append((int(parts[0]), int(parts[1]), parts[2]))
remaining_processes = [pid for pid, group, _ in processes if group in groups]
remaining_directories = [path for path in fixtures if Path(path).exists()]
open_ports = []
for port in sorted(ports):
    with socket.socket() as connection:
        connection.settimeout(0.2)
        if connection.connect_ex(("127.0.0.1", port)) == 0:
            open_ports.append(port)
assert not remaining_processes and not remaining_directories and not open_ports
production = [(pid, command) for pid, _, command in processes if command.startswith(str(installed) + "/")]
main = str(installed / installer.MAIN)
native = str(installed / installer.NATIVE)
main_pids = [pid for pid, command in production if command == main]
native_pids = [pid for pid, command in production if command == native or command.startswith(native + " ")]
debug = any("--remote-debugging" in command or "--inspect" in command or "--fixture" in command for _, command in production)
assert main_pids and native_pids and not debug
proof = {"passed": True, "installedBuild": build["build"], "installedMatchesTestedPackage": True,
         **identity, "strictSignatureVerified": True, "backupVerified": True, "backupPath": record["backupPath"],
         "extraBuildCopyRemoved": True, "businessDataMatchesBeforeAndAfterInstallation": True, "businessState": state,
         "sourceInputs": {"count": len(current["files"]), "combinedSHA256": current["combined"], "unchangedSinceBuild": True},
         "productionLaunch": {"mainPIDs": main_pids, "nativeHostPIDs": native_pids, "debugArgumentsPresent": debug},
         "testCleanup": {"fixturesChecked": len(fixtures), "processGroupsChecked": sorted(groups), "debugPortsChecked": sorted(ports),
                         "remainingTestProcesses": remaining_processes, "remainingFixtureDirectories": remaining_directories, "remainingDebugPorts": open_ports}}
(evidence / "installed-proof.json").write_text(json.dumps(proof, indent=2) + "\n")
print(json.dumps({"passed": True, "installedBuild": build["build"], "businessDataPreserved": True, "testFixturesCleaned": len(fixtures)}))
