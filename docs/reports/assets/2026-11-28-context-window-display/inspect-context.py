"""Extract usage counts and model capability fields without saving conversation text or credentials."""

import argparse
import json
import tomllib
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo


def inspect(rollout, codex_home, model):
    readings = []
    message_counts = {}
    turn = {}
    compactions = 0
    for line in rollout.open():
        event = json.loads(line)
        payload = event.get("payload", {})
        if event["type"] == "turn_context":
            turn = {key: payload.get(key) for key in ("turn_id", "model", "effort")}
        if event["type"] == "compacted":
            compactions += 1
        if event["type"] == "response_item" and payload.get("type") == "message":
            role = payload.get("role", "unknown")
            counts = message_counts.setdefault(role, {"messages": 0, "characters": 0, "messageLengths": []})
            counts["messages"] += 1
            length = sum(len(block.get("text", "")) for block in payload.get("content", []))
            counts["characters"] += length
            counts["messageLengths"].append(length)
        if event["type"] != "event_msg" or payload.get("type") != "token_count" or not payload.get("info"):
            continue
        info = payload["info"]
        usage = info["last_token_usage"]
        window = info.get("model_context_window")
        readings.append({
            "timestampUtc": event["timestamp"],
            "timestampShanghai": datetime.fromisoformat(event["timestamp"].replace("Z", "+00:00")).astimezone(ZoneInfo("Asia/Shanghai")).isoformat(),
            **turn,
            "last": usage,
            "cumulativeTotalTokens": info["total_token_usage"]["total_tokens"],
            "modelContextWindow": window,
            "percentage": round(100 * usage["total_tokens"] / window, 2) if window else None,
            "messagesAddedSincePreviousMeasurement": message_counts,
        })
        message_counts = {}

    config = tomllib.loads((codex_home / "config.toml").read_text())
    configured_path = Path(config["model_catalog_json"])
    if not configured_path.is_absolute():
        raise ValueError("Expected the explicitly configured model catalog to be an absolute path")
    configured = json.loads(configured_path.read_text())["models"]
    cached = json.loads((codex_home / "models_cache.json").read_text())["models"]
    fields = ("slug", "context_window", "effective_context_window_percent", "supports_search_tool", "tool_mode", "use_responses_lite", "multi_agent_version")
    selected = next(row for row in cached if row["slug"] == model)
    return {
        "source": "read-only local rollout and selected configuration metadata",
        "conversationTextSaved": False,
        "credentialsSaved": False,
        "model": model,
        "config": {
            "configuredProvider": config.get("model_provider"),
            "configuredCatalogFile": configured_path.name,
            "configuredModelIds": [row["slug"] for row in configured],
            "selectedModelInConfiguredCatalog": any(row["slug"] == model for row in configured),
            "explicitOverrides": {key: config.get(key) for key in ("model_context_window", "model_auto_compact_token_limit", "model_auto_compact_token_limit_scope")},
            "featureOverrideNames": sorted(config.get("features", {})),
            "configuredMcpServers": len(config.get("mcp_servers", {})),
        },
        "cachedSelectedModel": {key: selected.get(key) for key in fields},
        "cachedReferenceModel": {key: next(row for row in cached if row["slug"] == "gpt-6-astra").get(key) for key in fields},
        "compactionEvents": compactions,
        "measurements": readings,
        "limit": "Historical token events do not attribute tokens to individual instructions or tool definitions.",
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rollout", type=Path, required=True)
    parser.add_argument("--codex-home", type=Path, required=True)
    parser.add_argument("--model", default="gpt-6.1-sol")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    args.output.write_text(json.dumps(inspect(args.rollout, args.codex_home, args.model), ensure_ascii=False, indent=2) + "\n")
    print(args.output)
