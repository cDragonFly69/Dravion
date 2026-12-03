"""Read-only installation audit; reuses the verified macOS installer's digest format.

Only counts and hashes are exported. Chat text, plugin records and credentials
remain in the local database.
"""
import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import sqlite3


def digest(value):
    encoded = json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(encoded.encode()).hexdigest()


def canonical(value, field=""):
    if isinstance(value, dict):
        return {key: canonical(part, key) for key, part in value.items()}
    if isinstance(value, list):
        return sorted(value) if field == "weekdays" else [canonical(part) for part in value]
    return value


def snapshot(root):
    state = json.loads((root / "state.json").read_text())
    path = root / "workforce/workforce.sqlite"
    with sqlite3.connect(path.as_uri() + "?mode=ro", uri=True, timeout=2) as db:
        db.execute("BEGIN")
        messages = db.execute("SELECT channel_id,seq,id,body FROM messages ORDER BY channel_id,seq").fetchall()
        remote = db.execute("SELECT kind,id,body FROM objects WHERE kind IN (?,?) ORDER BY kind,id",
                            ("desktop-github", "desktop-github-action")).fetchall()
        plugins = [row[0] for row in db.execute("SELECT body FROM objects WHERE kind=? ORDER BY id",
                                              ("desktop-local-plugins",))]
        integrity = db.execute("PRAGMA quick_check").fetchone()[0]
    installations = [entry for raw in plugins for entry in json.loads(raw)]
    configuration = {key: state[key] for key in ("roles", "connections", "routing", "modelPolicies")}
    return {
        "messageCount": len(messages), "messagesSHA256": digest(messages),
        "configurationSHA256": digest(canonical(configuration)),
        "remoteRecordCount": len(remote), "remoteSHA256": digest(remote),
        "pluginsSHA256": digest(plugins), "pluginInstallationCount": len(installations),
        "pluginEnabledCount": sum(entry["enabled"] for entry in installations),
        "databaseQuickCheck": integrity,
    }


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--data-root", type=Path, default=Path.home() / "Library/Application Support/RelayNative")
parser.add_argument("--output", type=Path, required=True)
parser.add_argument("--compare", type=Path)
args = parser.parse_args()
current = snapshot(args.data_root.resolve())
record = {"checkedAtUTC": datetime.now(timezone.utc).isoformat(), "snapshot": current}
if args.compare:
    previous = json.loads(args.compare.read_text())["snapshot"]
    record["preserved"] = {key: current[key] == previous[key] for key in current}
args.output.write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n")
print(json.dumps(record, ensure_ascii=False, indent=2))
if current["databaseQuickCheck"] != "ok" or (args.compare and not all(record["preserved"].values())):
    raise SystemExit("Installed data differs; inspect the audit record without rewriting user data.")
