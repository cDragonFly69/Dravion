#!/usr/bin/env python3
"""Read-only checks for this proposal; no model calls or functional test claims."""

import datetime
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import unquote, urlsplit


ASSETS = Path(__file__).resolve().parent
ROOT = ASSETS.parents[3]
PLAN = "docs/milestones/S-client-employee-routing.md"
RESEARCH = "docs/research/employee-capability-evaluation-2026-11-10.md"
REPORT = "docs/reports/2026-11-10-client-employee-routing-plan.md"
DOCUMENTS = [PLAN, RESEARCH, REPORT]


def read_json(name):
    return json.loads((ASSETS / name).read_text())


def sections(path, heading_pattern):
    return [part for part in (ROOT / path).read_text().split("\n## ")[1:]
            if re.search(heading_pattern, part.split("\n", 1)[0])]


def main():
    documents = {path: (ROOT / path).read_text() for path in DOCUMENTS}
    checks = []

    def check(name, passed, detail):
        checks.append({"name": name, "passed": bool(passed), "detail": detail})

    missing_links, checked_links = [], 0
    for path, content in documents.items():
        for target in re.findall(r"\[[^\]]*\]\(([^)]+)\)", content):
            parsed = urlsplit(target)
            if parsed.scheme or not parsed.path:
                continue
            checked_links += 1
            if not ((ROOT / path).parent / unquote(parsed.path)).exists():
                missing_links.append({"document": path, "target": target})
    check("local_links", not missing_links, {"checked": checked_links, "missing": missing_links})

    requirements = sections("docs/requirements.md", r"\bR81\b")
    decision = sections("docs/decisions.md", r"^ADR-059：")
    check("requirement_scope", len(requirements) == 1 and all(term in requirements[0] for term in ["两个都做", "手动", "能力测试", "S0–S5"]), {"matching_sections": len(requirements)})
    check("decision_status", len(decision) == 1 and "Proposed" in decision[0].split("\n", 1)[0], {"matching_sections": len(decision)})
    phases = re.findall(r"^\| (S\d) ", documents[PLAN], re.M)
    check("implementation_phases", phases == [f"S{i}" for i in range(6)], phases)
    criteria = re.findall(r"^\| (SAC\d+) \|", documents[PLAN], re.M)
    check("acceptance_ids", criteria == [f"SAC{i:02}" for i in range(1, 29)], criteria)
    stale = [text for text in ["当前尚未收到这一偏好的答复", "真实评测初始化是可另选", "S0–S4", "SAC01–SAC18"] if any(text in value for value in documents.values())]
    check("superseded_preferences_removed", not stale, stale)

    sources = read_json("source-review.json")["files"]
    drift, missing_anchors = [], []
    for item in sources:
        raw = (ROOT / item["path"]).read_bytes()
        if hashlib.sha256(raw).hexdigest() != item["sha256"]:
            drift.append(item["path"])
        for anchor in item["anchors"]:
            if anchor["text"] not in raw.decode():
                missing_anchors.append({"path": item["path"], "anchor": anchor["text"]})
    check("current_source_snapshots", not drift and not missing_anchors, {"files": len(sources), "changed_since_snapshot": drift, "missing_anchors": missing_anchors})

    research = read_json("research-sources.json")
    repositories = research["repositories"]
    pins_valid = len(repositories) == 5 and all(re.fullmatch(r"[0-9a-f]{40}", item["commit"]) and re.fullmatch(r"[0-9a-f]{64}", item["root_license"]["sha256"]) for item in repositories)
    check("research_pins_and_scope", pins_valid and not research["upstream_imported"] and research["paid_model_calls"] == 0, "Five pinned repositories; source research only.")
    changes = read_json("change-review.json")
    check("recorded_document_preservation", all(item["original_content_preserved"] and item["removed_lines"] == 0 for item in changes["document_preservation"]), "Historical check of four pre-existing documents; original worktree is not reconstructed.")
    diff = subprocess.run(["git", "diff", "--check", "--", *changes["authored_paths"]], cwd=ROOT, text=True, capture_output=True, timeout=30)
    check("diff_whitespace", diff.returncode == 0, (diff.stdout + diff.stderr).strip())
    trailing = [f"{path}:{number}" for path in changes["authored_paths"] if (ROOT / path).exists() for number, line in enumerate((ROOT / path).read_text().splitlines(), 1) if line.rstrip() != line]
    check("including_untracked_whitespace", not trailing, trailing)

    result = {"checked_at": datetime.datetime.now(datetime.timezone.utc).isoformat(), "scope": "Document consistency, source snapshot and recorded change review; not runtime verification.", "passed": all(item["passed"] for item in checks), "checks": checks}
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result["passed"] else 1


if __name__ == "__main__":
    sys.exit(main())
