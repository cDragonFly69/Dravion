"""Read a Codex turn and emit selected diagnostic facts without copying user logs."""

import argparse
import json
import sqlite3
import tomllib
from datetime import datetime, timezone
from pathlib import Path


def readonly_database(path):
    connection = sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True)
    connection.execute("PRAGMA query_only=ON")
    return connection


def model_ids(path):
    data = json.loads(path.read_text())
    return [model["slug"] for model in data["models"]]


def inspect(args):
    database = readonly_database(args.orca_data / "agent-session-domain.db")
    try:
        rows = database.execute(
            "SELECT record_json FROM agent_session_records WHERE adopted_native_id=?",
            (args.thread,),
        ).fetchall()
        if len(rows) != 1:
            raise ValueError(f"Expected one session record; found {len(rows)}")
        record = json.loads(rows[0][0])
        items = [
            (ordinal, json.loads(payload))
            for ordinal, payload in database.execute(
                "SELECT ordinal,payload_json FROM journal_items "
                "WHERE session_id=? ORDER BY ordinal",
                (record["sessionId"],),
            )
        ]
    finally:
        database.close()

    turns = [
        (ordinal, item)
        for ordinal, item in items
        if item["body"].get("kind") == "turn"
        and item["body"].get("turnId") == args.turn
    ]
    if len(turns) != 1:
        raise ValueError(f"Expected one turn; found {len(turns)}")
    turn_ordinal, turn = turns[0]
    body = turn["body"]
    start = body["startedAt"]
    user_ordinal = next(
        ordinal for ordinal, item in items if item["itemId"] == body["userItemId"]
    )
    timeline = []
    for ordinal, item in items:
        item_body = item["body"]
        scoped = item.get("turnScope", {}).get("turnItemId") == turn["itemId"]
        before_turn = user_ordinal < ordinal < turn_ordinal
        if not (scoped or before_turn):
            continue
        fact = {
            "ordinal": ordinal,
            "observedAt": item["observedAt"],
            "elapsedMs": item["observedAt"] - start,
        }
        text = item_body.get("text", "")
        failure = item_body.get("failure", {})
        if text.startswith("Model metadata for "):
            fact["event"] = "model_metadata_missing"
        elif failure.get("kind") == "providerRetrying":
            retry = failure["retry"]
            fact.update(
                event="provider_retrying",
                retryLabel=failure["detail"]["text"],
                error=retry["error"],
                cause=retry["cause"],
            )
        elif text.startswith("Falling back from WebSockets to HTTPS transport."):
            fact["event"] = "websocket_to_https"
        elif item_body.get("kind") == "message" and item_body.get("role") == "assistant":
            fact.update(
                event="assistant_message",
                hasText=any(
                    block.get("type") == "text" and bool(block.get("text", "").strip())
                    for block in item_body["blocks"]
                ),
            )
        else:
            continue
        timeline.append(fact)

    state = readonly_database(args.codex_home / "state_5.sqlite")
    try:
        row = state.execute(
            "SELECT rollout_path,model_provider,cli_version FROM threads WHERE id=?",
            (args.thread,),
        ).fetchone()
    finally:
        state.close()
    if row is None:
        raise ValueError("Codex thread is missing from its state database")
    contexts = []
    completions = []
    with Path(row[0]).open() as source:
        for line in source:
            event = json.loads(line)
            payload = event.get("payload", {})
            if payload.get("turn_id") != args.turn:
                continue
            if event["type"] == "turn_context":
                contexts.append({key: payload[key] for key in ("model", "effort")})
            if event["type"] == "event_msg" and payload.get("type") == "task_complete":
                completions.append(
                    {
                        key: payload[key]
                        for key in ("duration_ms", "time_to_first_token_ms")
                    }
                )
    if len(contexts) != 1 or len(completions) != 1:
        raise ValueError("Expected one matching context and completion in the rollout")

    config_path = args.codex_home / "config.toml"
    config = tomllib.loads(config_path.read_text())
    catalog_path = Path(config["model_catalog_json"])
    if not catalog_path.is_absolute():
        raise ValueError("This diagnostic requires an absolute catalog path")
    configured_models = model_ids(catalog_path)
    cached_models = model_ids(args.codex_home / "models_cache.json")
    model = contexts[0]["model"]
    transition = next(event for event in timeline if event["event"] == "websocket_to_https")
    reply = next(event for event in timeline if event["event"] == "assistant_message")
    return {
        "threadId": args.thread,
        "turnId": args.turn,
        "sessionId": record["sessionId"],
        "persistedProvider": row[1],
        "rolloutCliVersion": row[2],
        "selected": contexts[0],
        "hasExplicitCcSwitchBinding": "ccSwitch" in record,
        "outcome": body["outcome"],
        "state": body["state"],
        "startedAt": start,
        "completedAt": body["completedAt"],
        "durationMs": body["durationMs"],
        "rollout": completions[0],
        "beforeHttpsMs": transition["elapsedMs"],
        "httpsToReplyMs": reply["observedAt"] - transition["observedAt"],
        "timeline": timeline,
        "catalog": {
            "configuredProvider": config["model_provider"],
            "configuredCatalogFile": catalog_path.name,
            "configuredModelIds": configured_models,
            "selectedModelInConfiguredCatalog": model in configured_models,
            "selectedModelInCache": model in cached_models,
            "configModifiedAt": datetime.fromtimestamp(
                config_path.stat().st_mtime, timezone.utc
            ).isoformat(),
        },
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--thread", required=True)
    parser.add_argument("--turn", required=True)
    parser.add_argument("--orca-data", type=Path, required=True)
    parser.add_argument("--codex-home", type=Path, required=True)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    rendered = json.dumps(inspect(args), ensure_ascii=False, indent=2) + "\n"
    if args.output:
        with args.output.open("x") as destination:
            destination.write(rendered)
        print(args.output)
    else:
        print(rendered, end="")
