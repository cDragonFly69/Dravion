"""Read local Dravion data and publish only counts and content hashes (adapted from R80)."""

import argparse
from collections import Counter
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import sqlite3


def normalized(value, key=""):
    if isinstance(value, dict):
        return {k: normalized(v, k) for k, v in value.items()}
    if isinstance(value, list):
        items = [normalized(v) for v in value]
        return sorted(items) if key == "weekdays" else items
    return value


def digest(value):
    data = json.dumps(normalized(value), sort_keys=True, ensure_ascii=False,
                      separators=(",", ":")).encode()
    return hashlib.sha256(data).hexdigest()


def snapshot(root):
    state = json.loads((root / "state.json").read_text())
    connection = sqlite3.connect((root / "workforce/workforce.sqlite").as_uri() + "?mode=ro", uri=True)
    try:
        connection.execute("BEGIN")
        objects = [(kind, identifier, json.loads(body)) for kind, identifier, body in
                   connection.execute("SELECT kind,id,body FROM objects ORDER BY kind,id")]
        messages = [json.loads(body) for (body,) in
                    connection.execute("SELECT body FROM messages ORDER BY channel_id,seq,id")]
    finally:
        connection.close()
    assignments = [body for kind, _, body in objects if kind == "assignment"]
    history = root / "input-history"
    history_hashes = {str(p.relative_to(history)): digest(json.loads(p.read_bytes()))
                      if p.suffix == ".json" else hashlib.sha256(p.read_bytes()).hexdigest()
                      for p in sorted(history.rglob("*")) if p.is_file()}
    return {
        "capturedAt": datetime.now(timezone.utc).isoformat(),
        "normalization": "Object keys and weekdays sets sorted; every other array keeps its order.",
        "stateHashes": {key: digest(value) for key, value in state.items()},
        "connectionFieldHashes": {item["id"]: {key: digest(value) for key, value in item.items()}
                                  for item in state.get("connections", [])},
        "employeeFieldHashes": {identifier: {key: digest(value) for key, value in body.items()}
                                for kind, identifier, body in objects if kind == "employee"},
        "taskCount": len(state["runs"]),
        "taskStates": dict(Counter(run["status"] for run in state["runs"])),
        "unconfirmedTasks": sum(run.get("externalTurnUnconfirmed") is True for run in state["runs"]),
        "messageCount": len(messages), "messageSHA256": digest(messages),
        "assignmentCount": len(assignments), "assignmentSHA256": digest(assignments),
        "assignmentStates": dict(Counter(item["state"] for item in assignments)),
        "assignmentCallStates": dict(Counter(item.get("callState") for item in assignments)),
        "objectKinds": dict(Counter(kind for kind, _, _ in objects)),
        "objectHashes": {kind: digest([(identifier, body) for k, identifier, body in objects if k == kind])
                         for kind in sorted({k for k, _, _ in objects})},
        "inputHistoryFileCount": len(history_hashes),
        "inputHistoryContentSHA256": digest(history_hashes),
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    parser.add_argument("--data-root", type=Path,
                        default=Path.home() / "Library/Application Support/RelayNative")
    arguments = parser.parse_args()
    result = snapshot(arguments.data_root.resolve())
    with arguments.output.open("x") as output:
        json.dump(result, output, ensure_ascii=False, indent=2)
        output.write("\n")
    print(json.dumps({"output": str(arguments.output), **{key: result[key] for key in
                     ["messageCount", "assignmentCount", "taskCount", "assignmentCallStates"]}}))


if __name__ == "__main__":
    main()
