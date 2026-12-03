#!/usr/bin/env python3
"""Verify this research bundle offline without extracting or running upstream code."""

from __future__ import annotations

import gzip
import hashlib
import json
from pathlib import Path
import re
import subprocess
import tarfile
from urllib.parse import unquote


def require(condition: bool, message: str) -> None:
    if not condition:
        raise RuntimeError(message)


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def read_json(path: Path):
    data = gzip.decompress(path.read_bytes()) if path.suffix == ".gz" else path.read_bytes()
    return json.loads(data)


def verify_links(document: Path, body: str) -> int:
    count = 0
    for target in re.findall(r"\[[^\]]+\]\(([^)]+)\)", body):
        if "://" in target:
            continue
        path, _, anchor = unquote(target).partition("#")
        resolved = (document.parent / path).resolve() if path else document
        require(resolved.is_file(), f"Missing link target in {document.name}: {target}")
        if anchor:
            require(f'id="{anchor}"' in resolved.read_text(), f"Missing explicit anchor: {target}")
        count += 1
    return count


def main() -> None:
    evidence = Path(__file__).resolve().parent
    root = evidence.parents[3]
    manifest = read_json(evidence / "source-manifest.json")
    archive = read_json(evidence / "archive-manifest.json")
    summary = read_json(evidence / "analysis-summary.json")
    identity = read_json(evidence / "source-identity.json")
    require(summary["commit"] == identity["commit"], "Research commit mismatch")
    require(digest((evidence / archive["file"]).read_bytes()) == archive["sha256"], "Archive hash mismatch")
    tree_meta = archive["sourceTree"]
    require(digest((evidence / tree_meta["file"]).read_bytes()) == tree_meta["sha256"], "Tree evidence hash mismatch")
    tree = read_json(evidence / tree_meta["file"])
    require(tree["truncated"] is False, "Git tree response was truncated")
    tree_entries = {entry["path"]: entry for entry in tree["tree"]}
    require(len(tree_entries) == identity["repositoryTreeEntries"], "Git tree entry count mismatch")
    source_by_path = {row["path"]: row for row in manifest}
    require(len(source_by_path) == len(manifest) == 50, "Source selection count or duplicate mismatch")
    archived: dict[str, bytes] = {}
    with tarfile.open(evidence / archive["file"], "r:gz") as bundle:
        members = bundle.getmembers()
        require(len(members) == len(manifest), "Unexpected archive entries")
        for member in members:
            require(member.isfile(), f"Unexpected non-file archive member: {member.name}")
            require(member.name.startswith("selected-source/"), "Unexpected archive root")
            name = member.name.removeprefix("selected-source/")
            require(name in source_by_path and name not in archived, f"Unexpected/duplicate source: {name}")
            stream = bundle.extractfile(member)
            require(stream is not None, f"Unreadable archive member: {name}")
            data = stream.read()
            row = source_by_path[name]
            require(len(data) == row["bytes"], f"Size mismatch: {name}")
            require(digest(data) == row["sha256"], f"SHA-256 mismatch: {name}")
            blob = hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()
            require(blob == row["gitBlobSHA"] == tree_entries[name]["sha"], f"Git blob mismatch: {name}")
            archived[name] = data
    require(archived["LICENSE"] == (evidence / "LICENSE.txt").read_bytes(), "License text mismatch")
    followup = read_json(evidence / "workbuddy-followup.json")
    require(followup["commit"] == identity["commit"], "WorkBuddy follow-up commit mismatch")
    followup_archive = followup["archive"]
    require(digest((evidence / followup_archive["file"]).read_bytes()) == followup_archive["sha256"], "WorkBuddy archive hash mismatch")
    followup_rows = {row["path"]: row for row in followup["sources"]}
    require(len(followup_rows) == len(followup["sources"]), "Duplicate WorkBuddy source")
    with tarfile.open(evidence / followup_archive["file"], "r:gz") as bundle:
        expected = {"workbuddy-source/" + path for path in followup_rows} | {"workbuddy-source/LICENSE"}
        require(set(bundle.getnames()) == expected and len(bundle.getmembers()) == len(expected), "Unexpected WorkBuddy archive entries")
        for member in bundle.getmembers():
            require(member.isfile(), f"Unexpected WorkBuddy non-file member: {member.name}")
            stream = bundle.extractfile(member)
            require(stream is not None, f"Unreadable WorkBuddy member: {member.name}")
            data = stream.read()
            name = member.name.removeprefix("workbuddy-source/")
            if name == "LICENSE":
                require(data == archived["LICENSE"], "WorkBuddy license mismatch")
                continue
            row = followup_rows[name]
            require(len(data) == row["bytes"] and digest(data) == row["sha256"], f"WorkBuddy source mismatch: {name}")
            blob = hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()
            require(blob == row["gitBlobSHA"] == tree_entries[name]["sha"], f"WorkBuddy Git blob mismatch: {name}")
            for finding in followup["findings"]:
                if finding.get("source") == name and "lines" in finding:
                    start, end = finding["lines"]
                    require(1 <= start <= end <= len(data.decode().splitlines()), f"Invalid WorkBuddy source range: {finding}")
    source_ranges = 0
    for finding in summary["findings"]:
        for source in finding["sources"]:
            lines = archived[source["path"]].decode().splitlines()
            require(1 <= source["startLine"] <= source["endLine"] <= len(lines), f"Invalid source range: {source}")
            source_ranges += 1
    commands = []
    for receipt in sorted(evidence.glob("*-command.json")):
        command = read_json(receipt)
        require(command["exitCode"] == 0, f"Failed analysis: {receipt.name}")
        output_path = evidence / command["output"]
        output = gzip.decompress(output_path.read_bytes()) if output_path.suffix == ".gz" else output_path.read_bytes()
        json.loads(output)
        if "sha256" in command:
            require(digest(output) == command["sha256"], f"Analysis output hash mismatch: {receipt.name}")
            require(len(output) == command["uncompressedBytes"], f"Analysis output size mismatch: {receipt.name}")
        commands.append(receipt.name)
    require(len(commands) == 4, "Expected four analysis receipts")
    json_count = 0
    for file in sorted(evidence.iterdir()):
        if file.name.endswith((".json", ".json.gz")):
            read_json(file)
            json_count += 1
    report = root / "docs/reports/2026-11-21-magpie-implementation-research.md"
    link_count = verify_links(report, report.read_text())
    for relative, anchor in [
        ("docs/requirements.md", "magpie-research-20261121"),
        ("docs/milestones/CA-claude-accounts.md", "magpie-research-20261121"),
        ("docs/source-provenance.md", "magpie-research-20261121"),
    ]:
        path = root / relative
        body = path.read_text()
        marker = f'<a id="{anchor}"></a>'
        require(body.count(marker) == 1, f"Missing/duplicate research anchor: {relative}")
        section = body.split(marker, 1)[1]
        following = section.find("\n## ", section.find("\n## ") + 1)
        section = section[:following] if following >= 0 else section
        link_count += verify_links(path, section)
    cleanup = read_json(evidence / "cleanup-verification.json")
    require(cleanup["status"] == "passed", "Cleanup not complete")
    permanent_files = [str(p.relative_to(root)) for p in evidence.iterdir() if p.is_file()]
    ignored = subprocess.run(["git", "check-ignore", "--", *permanent_files], cwd=root, capture_output=True, text=True)
    require(ignored.returncode in (0, 1), f"git check-ignore failed: {ignored.stderr}")
    require(not ignored.stdout.strip(), f"Evidence is ignored by Git: {ignored.stdout}")
    print(json.dumps({
        "status": "passed", "scope": "offline research evidence and documentation integrity; no product/runtime verification",
        "commit": identity["commit"], "verifiedSourceFiles": len(archived),
        "verifiedSourceBytes": sum(map(len, archived.values())), "verifiedGitTreeEntries": len(tree_entries),
        "verifiedWorkBuddyFollowupFiles": len(followup_rows),
        "verifiedWorkBuddyFollowupBytes": sum(row["bytes"] for row in followup_rows.values()),
        "verifiedSourceRanges": source_ranges, "successfulAnalysisReceipts": commands,
        "parsedJSONFiles": json_count, "verifiedLocalLinks": link_count,
        "licensePreserved": True, "evidenceIgnoredByGit": False, "cleanup": cleanup["status"],
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
