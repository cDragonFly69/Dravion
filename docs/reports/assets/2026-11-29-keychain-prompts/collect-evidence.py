"""Read only: bundle signatures, process identities and Keychain ACL metadata."""

import datetime
import hashlib
import json
from pathlib import Path
import plistlib
import re
import subprocess
import tempfile


HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
USER_ROOT = Path.home()


def run(arguments, timeout=30):
    result = subprocess.run(
        arguments, capture_output=True, text=True, timeout=timeout, check=False
    )
    return {"exitCode": result.returncode, "output": (result.stdout + result.stderr).strip()}


def bundle_record(app, verify):
    info = plistlib.loads((app / "Contents/Info.plist").read_bytes())
    metadata = run(["/usr/bin/codesign", "-dv", "--verbose=4", str(app)])
    if metadata["exitCode"]:
        raise RuntimeError(metadata["output"])
    signing = dict(re.findall(r"^(Identifier|CDHash|Signature|TeamIdentifier)=(.*)$", metadata["output"], re.M))
    requirement = run(["/usr/bin/codesign", "-d", "-r-", str(app)])
    record = {
        "app": str(app),
        "bundle": {key: info.get(key) for key in [
            "CFBundleName", "CFBundleDisplayName", "CFBundleIdentifier",
            "CFBundleExecutable", "CFBundleShortVersionString",
        ]},
        "signing": signing,
        "designatedRequirement": requirement,
    }
    if verify:
        record["strictVerification"] = run(["/usr/bin/codesign", "--verify", "--deep", "--strict", str(app)], 60)
    return record


def timestamp(milliseconds):
    return datetime.datetime.fromtimestamp(milliseconds / 1000, datetime.timezone(datetime.timedelta(hours=8))).isoformat()


def hang_record():
    path = USER_ROOT / "Library/Application Support/orca/main-thread-hang.json"
    if not path.exists():
        return {"present": False}
    source = json.loads(path.read_text())
    return {
        "present": True,
        "parentPid": source.get("parentPid"),
        "detectedAt": timestamp(source["detectedAt"]),
        "unresponsiveMs": source.get("unresponsiveMs"),
        "selfRecovered": source.get("selfRecovered"),
        "observations": [{
            "kind": item.get("kind"),
            "detectedAt": timestamp(item["detectedAt"]),
            "resolvedAt": timestamp(item["resolution"]["wallMs"]) if item.get("resolution") else None,
            "native": item.get("native"),
        } for item in source.get("observations", [])],
    }


def main():
    # Never export a key, request password bytes, unlock or alter an ACL.
    with tempfile.TemporaryDirectory(prefix="tavro-keychain-metadata-") as temporary:
        executable = str(Path(temporary) / "read-keychain-acl")
        compiled = run([
            "/usr/bin/clang", "-fobjc-arc", "-Wno-deprecated-declarations",
            "-framework", "Foundation", "-framework", "Security",
            str(HERE / "read-keychain-acl.m"), "-o", executable,
        ])
        if compiled["exitCode"]:
            raise RuntimeError(compiled["output"])
        metadata = run([executable])
        if metadata["exitCode"]:
            raise RuntimeError(metadata["output"])
        keychain = json.loads(metadata["output"])
    processes = run(["/bin/ps", "-axo", "pid,ppid,lstart,comm"])
    if processes["exitCode"]:
        raise RuntimeError(processes["output"])
    packages = []
    for app, verify in [
        (Path("/Applications/Tavro.app"), True),
        (ROOT / ".dravion/github-account-avatar/previous-Tavro.app", False),
        (Path("/Applications/Dravion.app"), True),
    ]:
        if app.exists():
            packages.append(bundle_record(app, verify))
    receipt = ROOT / "docs/reports/assets/2026-11-29-github-account-avatar/verification/package.result.json"
    previous = json.loads(receipt.read_text())
    evidence = {
        "observedAt": datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat(),
        "scope": "Read-only diagnosis; no application launch, password read or Keychain mutation",
        "bundles": packages,
        "activeMainProcesses": [line.strip() for line in processes["output"].splitlines() if re.search(r"/Applications/(Tavro|Dravion)\.app/Contents/MacOS/(Tavro|Dravion)$", line)],
        "keychainMetadata": keychain,
        "keychainSettings": run(["/usr/bin/security", "show-keychain-info"]),
        "availableCertificateCount": len(re.findall(r'^\s*\d+\) [A-F0-9]+ ', run(["/usr/bin/security", "find-identity", "-v", "-p", "codesigning"])["output"], re.M)),
        "packaging": {
            "receipt": str(receipt.relative_to(ROOT)),
            "versionFlag": [part for part in previous["command"] if part.startswith("ORCA_LOCAL_BUILD_VERSION=")],
            "signatureFlags": [part for part in previous["command"] if part.startswith("--config.mac.identity=")],
            "exitCode": previous["exitCode"],
        },
        "hang": hang_record(),
        "realGitIndexSha256": hashlib.sha256((ROOT / ".git/index").read_bytes()).hexdigest(),
    }
    # Retain only the product diagnostic metadata and anonymize the local user path.
    serialized = json.dumps(evidence, ensure_ascii=False, indent=2).replace(str(USER_ROOT), "<home>") + "\n"
    (HERE / "diagnosis.json").write_text(serialized)
    print(json.dumps({"output": str(HERE / "diagnosis.json"), "bundleCount": len(packages), "passwordRequested": keychain["passwordRequested"]}))


if __name__ == "__main__":
    main()
