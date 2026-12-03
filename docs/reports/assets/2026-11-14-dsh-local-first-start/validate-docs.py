"""Check this documentation increment without changing historical evidence."""

from datetime import datetime, timezone
from hashlib import sha256
from pathlib import Path
import json
import re
from urllib.parse import unquote


directory = Path(__file__).resolve().parent
repository = directory.parents[3]
output = directory / "document-validation.json"
baseline = json.loads((directory / "document-baseline.json").read_text())
failures = []
links = 0

for relative in baseline["documents"]:
    path = repository / relative
    markdown = path.read_text()
    prose = re.sub(r"```[\s\S]*?```", "", markdown)
    for target in re.findall(r"!?\[[^\]]*\]\(([^)\n]+)\)", prose):
        target = target.removeprefix("<").removesuffix(">")
        if re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*:", target) or target.startswith("#"):
            continue
        destination = (path.parent / unquote(target.split("#", 1)[0])).resolve()
        if destination != output and not destination.is_file():
            failures.append(f"Missing local file: {relative}: {target}")
        links += 1

history = []
for record in baseline["historicalReports"]:
    current = (repository / record["path"]).read_text()
    title, _, rest = current.partition("\n\n")
    notice, _, body = rest.partition("\n\n")
    if not notice.startswith("2026-11-14 后续确认："):
        failures.append(f"Missing confirmation notice: {record['path']}")
    restored = (title + "\n\n" + body).encode()
    actual = sha256(restored).hexdigest()
    preserved = actual == record["originalSHA256"]
    if not preserved:
        failures.append(f"Historical report changed beyond its notice: {record['path']}")
    history.append({**record, "bodyPreserved": preserved, "restoredSHA256": actual})

requirements = (repository / "docs/requirements.md").read_text()
decisions = (repository / "docs/decisions.md").read_text()
new_requirement = len(re.findall(r"^## .+（R96）$", requirements, re.MULTILINE))
new_decision = len(re.findall(r"^## ADR-070：.+Accepted）$", decisions, re.MULTILINE))
if new_requirement != 1 or new_decision != 1:
    failures.append("R96 and Accepted ADR-070 must each have one defining heading")

inventory_relative = "docs/reports/assets/2026-11-14-dsh-self-hosted-product-plan/feature-inventory.json"
inventory_bytes = (repository / inventory_relative).read_bytes()
inventory = json.loads(inventory_bytes)
inventory_rows = inventory["domains"] + inventory["cross_cutting_constraints"]
historical_ids = {item for row in inventory_rows for item in row["requirement_ids"]}
current_ids = set(re.findall(r"\bR\d{2,3}\b", requirements, re.ASCII))
undefined_historical_ids = sorted(historical_ids - current_ids)
if len(inventory["domains"]) != 15:
    failures.append("The historical feature inventory must retain its fifteen domains")
if sorted(historical_ids) != inventory["requirement_coverage"]["covered_ids"]:
    failures.append("Historical inventory rows and declared requirement coverage differ")
if inventory["requirement_coverage"]["uncovered_defined_ids"]:
    failures.append("The historical inventory has unresolved coverage gaps")
if undefined_historical_ids:
    failures.append(f"Historical inventory references undefined requirements: {undefined_historical_ids}")
historical_inventory = {
    "path": inventory_relative,
    "sha256": sha256(inventory_bytes).hexdigest(),
    "validation": "Historical inventory is a subset of current requirements; R96 is validated separately.",
    "domains": len(inventory["domains"]),
    "historicalRequirementCount": len(historical_ids),
    "currentRequirementCount": len(current_ids),
    "newRequirementIDs": sorted(current_ids - historical_ids),
    "undefinedHistoricalIDs": undefined_historical_ids,
}

milestone = (repository / "docs/milestones/DSH-local-first.md").read_text()
stages = sorted(set(re.findall(r"\| (DSH[0-5])(?: | \|)", milestone)))
acceptance = sorted(set(re.findall(r"\| (DSH-AC\d{2}) \|", milestone)))
if stages != [f"DSH{index}" for index in range(6)]:
    failures.append("DSH0–DSH5 stage definitions are incomplete")
if acceptance != [f"DSH-AC{index:02d}" for index in range(1, 13)]:
    failures.append("DSH acceptance definitions are incomplete")

for relative, obsolete in baseline["obsoleteStatusPhrases"].items():
    text = (repository / relative).read_text()
    for phrase in obsolete:
        if phrase in text:
            failures.append(f"Obsolete status: {relative}: {phrase}")

result = {
    "status": "passed" if not failures else "failed",
    "checkedAt": datetime.now(timezone.utc).isoformat(),
    "command": "python3 docs/reports/assets/2026-11-14-dsh-local-first-start/validate-docs.py",
    "documents": baseline["documents"],
    "localFileLinks": links,
    "newRequirement": "R96",
    "newDecision": "ADR-070 Accepted",
    "stages": stages,
    "acceptanceIDs": acceptance,
    "historicalReports": history,
    "historicalInventory": historical_inventory,
    "failures": failures,
    "scope": "Local file links, new requirement/ADR definitions, historical requirement subset, stage IDs, current status phrases and preservation of four historical report bodies only. The historical inventory is read without changing its JSON or hash. No product tests, builds, runtime, remote links or platform acceptance.",
}
output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
print(json.dumps({"status": result["status"], "localFileLinks": links, "historicalReportsPreserved": sum(item["bodyPreserved"] for item in history), "historicalRequirementCount": len(historical_ids), "newRequirementIDs": historical_inventory["newRequirementIDs"], "failures": failures}, ensure_ascii=False))
raise SystemExit(0 if not failures else 1)
