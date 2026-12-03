"""Move inventoried Dravion app copies to Trash after a verified installation.

Reuses the identity and process checks from the 2026-11-13 cleanup-final.py.
"""
import argparse
import json
from pathlib import Path
import plistlib
import subprocess


parser = argparse.ArgumentParser(description=__doc__)
for option in ("manifest", "installation", "record"):
    parser.add_argument("--" + option, type=Path, required=True)
args = parser.parse_args()
installation = json.loads(args.installation.read_text())
manifest = json.loads(args.manifest.read_text())
installed = Path(installation["installedPath"])
build = installation["build"]
trash = Path(installation["backupPath"]).parent
if not all(installation["preserved"].values()) or not installation["installedMatchesTestedPackage"]:
    raise RuntimeError("Installation verification must succeed before cleanup")
if trash.parent != Path.home() / ".Trash" or trash.is_symlink() or not trash.is_dir():
    raise RuntimeError("Unexpected installation Trash directory")
if args.record.exists():
    raise RuntimeError("Inspect the existing cleanup record before retrying")
info = plistlib.loads((installed / "Contents/Info.plist").read_bytes())
if info["CFBundleVersion"] != build or info["CFBundleIdentifier"] != installation["bundleID"]:
    raise RuntimeError("Installed application changed")
subprocess.run(["codesign", "--verify", "--deep", "--strict", str(installed)], check=True, timeout=45)
targets = [row for row in manifest["apps"]
           if Path(row["realPath"]) != installed and Path(row["realPath"]).exists()]
if any(not row["build"].isdigit() or row["build"] > build for row in targets):
    raise RuntimeError("A newer or unidentified application must be inspected first")
record = {"retainedApp": str(installed), "retainedBuild": build,
          "deletionMode": "moved-to-Trash", "trashEmptied": False, "removed": []}
register = "/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister"


def save():
    args.record.write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n")


save()
for index, row in enumerate(targets, start=1):
    path = Path(row["realPath"])
    if path.is_symlink() or path.suffix != ".app" or path.resolve() != path:
        raise RuntimeError(f"Unexpected cleanup path: {path}")
    actual = plistlib.loads((path / "Contents/Info.plist").read_bytes())
    if actual.get("CFBundleIdentifier") not in {"ai.dravion.desktop.universal", "local.relay.native"}:
        raise RuntimeError(f"Not a Dravion main application: {path}")
    if str(actual.get("CFBundleVersion")) != row["build"]:
        raise RuntimeError(f"Application changed after inventory: {path}")
    processes = subprocess.check_output(["ps", "-axo", "comm="], text=True)
    if any(command.strip().startswith(str(path) + "/") for command in processes.splitlines()):
        raise RuntimeError(f"Application is still running: {path}")
    destination = trash / f"Dravion-duplicate-{row['build']}-{index}.app"
    if destination.exists():
        raise RuntimeError(f"Trash destination already exists: {destination}")
    unregister = subprocess.run([register, "-u", str(path)], capture_output=True, text=True, timeout=10)
    absent = unregister.returncode == 1 and "-10814" in unregister.stdout + unregister.stderr
    if unregister.returncode and not absent:
        raise RuntimeError(f"Launch Services unregister failed: {unregister.stderr}")
    path.rename(destination)
    record["removed"].append({"originalPath": str(path), "trashPath": str(destination),
                              "build": row["build"], "wasRegistered": not absent})
    save()
subprocess.run([register, "-f", str(installed)], check=True, timeout=10)
record["removedCount"] = len(record["removed"])
record["allOriginalPathsRemoved"] = all(not Path(row["originalPath"]).exists() for row in record["removed"])
save()
print(json.dumps(record, ensure_ascii=False))
