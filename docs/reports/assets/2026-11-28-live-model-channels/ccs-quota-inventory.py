#!/usr/bin/env python3
"""Read-only CC Switch quota inventory; no model requests or script evaluation.

Adapters follow Dravion c276d0b22a8afa28490083d9a300300216298abc:
platforms/desktop/Sources/Relay/APIUse/Providers/CCSwitch/CCSwitchBalances.swift,
ZaiUsageService.swift and Sub2APIUsageService.swift (Apache-2.0 upstream).
The provider ID and safe-name rules follow src/main/cc-switch/cc-switch-provider.ts.
Only this sanitized inventory may be printed or saved; credentials stay in memory.
"""

import argparse
import collections
import contextlib
import datetime as dt
import hashlib
import json
import math
import os
import pathlib
import re
import socket
import sqlite3
import ssl
import time
import tomllib
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

MAX_FIELD_BYTES = 2 * 1024 * 1024
MAX_REPLY_BYTES = 256 * 1024
MAX_PROVIDERS_PER_APP = 512
SUB2_PATH = "/v1/usage"
OFFICIAL_HOSTS = {"open.bigmodel.cn", "api.z.ai"}
KNOWN_TEMPLATES = {"balance", "token_plan", "official_subscription", "general"}


class InventoryError(Exception):
    pass


def object_value(value):
    return value if isinstance(value, dict) else {}


def nonempty(value):
    return value.strip() if isinstance(value, str) else ""


def stamp():
    return dt.datetime.now(dt.timezone.utc).isoformat().replace("+00:00", "Z")


def number(value):
    if isinstance(value, bool) or not isinstance(value, (int, float, str)):
        return None
    try:
        result = float(value)
    except (ValueError, OverflowError):
        return None
    return result if math.isfinite(result) else None


def unknown(reason):
    return {"classification": "unknown", "reason": reason}


def route_id(app, identifier):
    source = json.dumps([app, identifier], ensure_ascii=False, separators=(",", ":"))
    source = re.sub(r"[\ud800-\udfff]", lambda m: "\\u%04x" % ord(m[0]), source)
    return "ccs-" + hashlib.sha256(source.encode("utf-8")).hexdigest()


def safe_name(value, secrets):
    name = nonempty(value)
    if not name or len(name) > 256 or any(unicodedata.category(c) == "Cc" for c in name):
        return "CC Switch provider"
    if any(s and (name == s or (len(s) >= 12 and s in name)) for s in secrets):
        return "CC Switch provider"
    return name


def endpoint(value):
    text = nonempty(value)
    if not text or len(text) > 2048 or any(ord(c) < 33 for c in text):
        raise InventoryError("invalid_endpoint")
    try:
        url = urllib.parse.urlsplit(text)
        port = url.port or 443
    except ValueError:
        raise InventoryError("invalid_endpoint") from None
    if (url.scheme != "https" or not url.hostname or url.username or url.password
            or url.query or url.fragment or "\\" in text):
        raise InventoryError("https_without_credentials_required")
    return url, (url.scheme, url.hostname.lower(), port)


def secret(value):
    text = nonempty(value)
    if (not text or len(text) > 4096 or any(ord(c) < 32 or ord(c) > 126 for c in text)):
        raise InventoryError("missing_or_invalid_api_key")
    return text


def settings_route(app, raw, category):
    settings = object_value(json.loads(raw))
    if app == "claude":
        env = object_value(settings.get("env"))
        base = nonempty(env.get("ANTHROPIC_BASE_URL"))
        key = nonempty(env.get("ANTHROPIC_AUTH_TOKEN")) or nonempty(env.get("ANTHROPIC_API_KEY"))
    else:
        config = tomllib.loads(settings.get("config") or "")
        selected = object_value(object_value(config.get("model_providers")).get(config.get("model_provider")))
        base = nonempty(selected.get("base_url")) or nonempty(config.get("base_url"))
        key = nonempty(object_value(settings.get("auth")).get("OPENAI_API_KEY")) or nonempty(selected.get("experimental_bearer_token"))
    official = category == "official" and not base and not key
    return base, key, official


def query_plan(usage, source_base, source_key):
    if usage.get("enabled") is not True:
        raise InventoryError("usage_query_disabled")
    template = usage.get("templateType")
    if template == "official_subscription":
        raise InventoryError("native_subscription_query_required")
    source, source_origin = endpoint(source_base)
    base = nonempty(usage.get("baseUrl")) or source_base
    parsed, origin = endpoint(base)
    if source_origin != origin:
        raise InventoryError("cross_origin_billing_override_not_approved")
    key = secret(nonempty(usage.get("apiKey")) or source_key)
    if key != secret(source_key):
        raise InventoryError("quota_key_differs_from_model_route")
    if template == "balance":
        if origin != ("https", "api.deepseek.com", 443):
            raise InventoryError("balance_adapter_not_supported")
        return "deepseek", [("https://api.deepseek.com/user/balance", "Bearer " + key)]
    if template == "token_plan":
        if parsed.hostname not in OFFICIAL_HOSTS or origin[2] != 443:
            raise InventoryError("coding_plan_origin_not_supported")
        root = "https://" + parsed.hostname
        return "glm-plan", [(root + "/api/monitor/usage/quota/limit", "Bearer " + key),
                            (root + "/api/biz/account/query-customer-account-report", key)]
    if template not in (None, "", "general"):
        raise InventoryError("unrecognized_usage_template")
    code = usage.get("code")
    if not isinstance(code, str) or len(code.encode("utf-8")) > MAX_FIELD_BYTES:
        raise InventoryError("unrecognized_usage_template")
    urls = re.findall(r"\burl\s*:\s*([\"'`])(.+?)\1", code)
    methods = re.findall(r"\bmethod\s*:\s*([\"'`])(.+?)\1", code)
    if (len(urls) != 1 or len(methods) != 1 or methods[0][1] != "GET"
            or not re.search(r"Bearer\s+\{\{apiKey\}\}", code)
            or "{{accessToken}}" in code or "{{userId}}" in code):
        raise InventoryError("unrecognized_usage_template")
    raw_url = urls[0][1]
    if not raw_url.startswith("{{baseUrl}}") or "{{" in raw_url[len("{{baseUrl}}"):]:
        raise InventoryError("unrecognized_usage_template")
    target = base.rstrip("/") + raw_url[len("{{baseUrl}}") :]
    target_url, target_origin = endpoint(target)
    if target_origin != source_origin or not target_url.path.rstrip("/").endswith(SUB2_PATH):
        raise InventoryError("usage_endpoint_not_recognized")
    return "sub2api", [(target, "Bearer " + key)]


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def tls_context():
    try:
        context = ssl.create_default_context()
    except (OSError, ssl.SSLError):
        raise InventoryError("configured_tls_trust_store_unreadable") from None
    paths = ssl.get_default_verify_paths()
    source = "python-default"
    has_capath = bool(paths.capath and pathlib.Path(paths.capath).is_dir())
    if context.cert_store_stats()["x509_ca"] == 0 and not has_capath:
        if os.environ.get("SSL_CERT_FILE") or os.environ.get("SSL_CERT_DIR"):
            raise InventoryError("configured_tls_trust_store_empty")
        try:
            import certifi
        except ImportError:
            raise InventoryError("tls_trust_store_missing") from None
        try:
            context = ssl.create_default_context(cafile=certifi.where())
        except (OSError, ssl.SSLError):
            raise InventoryError("certifi_tls_trust_store_unreadable") from None
        source = "installed-certifi"
        if context.cert_store_stats()["x509_ca"] == 0:
            raise InventoryError("tls_trust_store_empty")
    if not context.check_hostname or context.verify_mode != ssl.CERT_REQUIRED:
        raise InventoryError("tls_verification_required")
    return context, {"trustStore": source, "caCount": context.cert_store_stats()["x509_ca"],
                     "certificateRequired": True, "hostnameVerification": True}


def transport_failure(error):
    underlying = error.reason if isinstance(error, urllib.error.URLError) else error
    result = {"status": "error", "reason": "network_error"}
    if isinstance(underlying, ssl.SSLCertVerificationError):
        result["reason"] = "tls_certificate_error"
        code = getattr(underlying, "verify_code", None)
        if isinstance(code, int):
            result["certificateVerifyCode"] = code
    elif isinstance(underlying, ssl.SSLError):
        result["reason"] = "tls_handshake_error"
    elif isinstance(underlying, socket.gaierror):
        result["reason"] = "dns_error"
    elif isinstance(underlying, TimeoutError):
        result["reason"] = "timeout"
    elif isinstance(underlying, PermissionError):
        result["reason"] = "network_permission_denied"
    elif isinstance(underlying, ConnectionRefusedError):
        result["reason"] = "connection_refused"
    elif isinstance(underlying, ConnectionResetError):
        result["reason"] = "connection_reset"
    return result


def fetch_json(url, authorization, timeout):
    endpoint(url)
    headers = {"Accept": "application/json"}
    if authorization is not None:
        headers["Authorization"] = authorization
    request = urllib.request.Request(url, method="GET", headers=headers)
    started = time.monotonic()
    tls = {}

    def finish(body, status):
        return body, {**status, "elapsedMs": round((time.monotonic() - started) * 1000), **tls}

    try:
        context, tls = tls_context()
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect(),
                                            urllib.request.HTTPSHandler(context=context))
        with opener.open(request, timeout=timeout) as response:
            if response.status != 200:
                return finish(None, {"status": "error", "reason": "http_error", "httpStatus": response.status})
            chunks = []
            size = 0
            while size <= MAX_REPLY_BYTES:
                if time.monotonic() - started >= timeout:
                    return finish(None, {"status": "error", "reason": "timeout"})
                chunk = response.read1(min(65536, MAX_REPLY_BYTES + 1 - size))
                if not chunk:
                    break
                size += len(chunk)
                chunks.append(chunk)
            if size > MAX_REPLY_BYTES:
                return finish(None, {"status": "error", "reason": "reply_too_large"})
            body = json.loads(b"".join(chunks))
            if not isinstance(body, dict):
                return finish(None, {"status": "error", "reason": "invalid_reply"})
            return finish(body, {"status": "ok", "httpStatus": 200})
    except urllib.error.HTTPError as error:
        return finish(None, {"status": "error", "reason": "redirect_blocked" if 300 <= error.code < 400 else "http_error", "httpStatus": error.code})
    except (urllib.error.URLError, ssl.SSLError, OSError) as error:
        return finish(None, transport_failure(error))
    except InventoryError as error:
        return finish(None, {"status": "error", "reason": str(error)})
    except (json.JSONDecodeError, UnicodeError, ValueError):
        return finish(None, {"status": "error", "reason": "invalid_reply"})


def wallet(remaining, unit=None):
    amount = number(remaining)
    if amount is None:
        return unknown("remaining_not_reported")
    result = {"classification": "positive" if amount > 0 else "zero"}
    normalized = nonempty(unit).upper()
    if normalized in {"CNY", "USD", "EUR", "GBP", "JPY", "HKD", "TOKENS", "CREDITS"}:
        result["unit"] = normalized
    return result


def deepseek_quota(body):
    if body.get("is_available") is False:
        return unknown("provider_reports_unavailable")
    balances = body.get("balance_infos")
    if not isinstance(balances, list) or not balances:
        return unknown("remaining_not_reported")
    values = [wallet(object_value(row).get("total_balance"), object_value(row).get("currency")) for row in balances]
    classification = combine_pools(values)
    return {"classification": classification, "wallets": values}


def combine_pools(values):
    classes = [value["classification"] for value in values]
    if "positive" in classes:
        return "positive"
    if classes and all(value == "zero" for value in classes):
        return "zero"
    return "unknown"


def limit_classification(row):
    remaining = number(row.get("remaining"))
    total = number(row.get("limit"))
    used = number(row.get("used"))
    if remaining is not None:
        return {"classification": "positive" if remaining > 0 else "zero"}
    if total is not None and total > 0 and used is not None and used >= 0:
        return {"classification": "positive" if used < total else "zero"}
    return unknown("limit_not_reported")


def combine_limits(values):
    classes = [value["classification"] for value in values]
    if "zero" in classes:
        return "zero"
    if classes and all(value == "positive" for value in classes):
        return "positive"
    return "unknown"


def sub2api_quota(body):
    if body.get("isValid") is False or body.get("success") is False:
        return unknown("provider_reports_invalid")
    limits = []
    quota = body.get("quota")
    if isinstance(quota, dict):
        limits.append(limit_classification(quota))
    subscription = body.get("subscription")
    if isinstance(subscription, dict):
        for period in ("daily", "weekly", "monthly"):
            cap = number(subscription.get(period + "_limit_usd"))
            if cap is not None and cap > 0:
                limits.append(limit_classification({"limit": cap, "used": subscription.get(period + "_usage_usd")}))
    rate_limits = body.get("rate_limits")
    if rate_limits is not None and not isinstance(rate_limits, list):
        return unknown("invalid_limit_reply")
    for row in rate_limits or []:
        if not isinstance(row, dict):
            return unknown("invalid_limit_reply")
        reset = row.get("reset_at")
        if isinstance(reset, str):
            try:
                if dt.datetime.fromisoformat(reset.replace("Z", "+00:00")) <= dt.datetime.now(dt.timezone.utc):
                    limits.append(unknown("window_reset_requires_refresh"))
                    continue
            except (ValueError, TypeError):
                limits.append(unknown("invalid_reset_time"))
                continue
        limits.append(limit_classification(row))
    if limits:
        return {"classification": combine_limits(limits), "limits": limits}
    return wallet(body.get("balance", body.get("remaining")), body.get("unit"))


def glm_plan_quota(body):
    if body.get("success") is not True or body.get("code") != 200:
        return unknown("plan_reply_not_successful")
    limits = object_value(body.get("data")).get("limits")
    if not isinstance(limits, list):
        return unknown("plan_limits_not_reported")
    values = []
    for value in limits:
        row = object_value(value)
        if row.get("type") not in {"TOKENS_LIMIT", "CREDIT_LIMIT"}:
            continue
        reset = number(row.get("nextResetTime"))
        if reset is not None and reset <= time.time() * 1000:
            values.append(unknown("window_reset_requires_refresh"))
            continue
        total, used, remaining = number(row.get("usage")), number(row.get("currentValue")), number(row.get("remaining"))
        if total is not None and total > 0 and (used is not None or remaining is not None):
            counted = max(total - remaining, used or 0) if remaining is not None else used
            values.append(limit_classification({"limit": total, "used": counted}))
            continue
        percentage = number(row.get("percentage"))
        values.append({"classification": "positive" if percentage < 100 else "zero"}
                      if percentage is not None and percentage >= 0 else unknown("limit_not_reported"))
    return {"classification": combine_limits(values), "limits": values}


def execute_plan(adapter, requests, timeout, transport=fetch_json):
    reads = [transport(url, authorization, timeout) for url, authorization in requests]
    checks = [status for _, status in reads]
    observed = stamp()
    if adapter == "glm-plan":
        plan_body, wallet_body = reads[0][0], reads[1][0]
        plan = glm_plan_quota(plan_body) if plan_body is not None else unknown(checks[0]["reason"])
        if wallet_body is None or wallet_body.get("success") is False:
            money = unknown("wallet_reply_not_successful")
        else:
            account = object_value(wallet_body.get("data")) or wallet_body
            money = wallet(account.get("availableBalance", account.get("balance")),
                           "CNY" if urllib.parse.urlsplit(requests[0][0]).hostname == "open.bigmodel.cn" else "USD")
        result = {"classification": combine_pools([plan, money]), "plan": plan, "wallet": money,
                  "scope": "coding_plan_and_wallet_model_entitlement_unverified"}
    elif reads[0][0] is None:
        result = unknown(checks[0]["reason"])
    else:
        result = deepseek_quota(reads[0][0]) if adapter == "deepseek" else sub2api_quota(reads[0][0])
    return {**result, "observedAt": observed, "checks": checks}


def read_rows(path):
    uri = pathlib.Path(path).expanduser().resolve().as_uri() + "?mode=ro"
    with contextlib.closing(sqlite3.connect(uri, uri=True, timeout=0.2)) as database:
        database.execute("PRAGMA query_only=ON")
        database.row_factory = sqlite3.Row
        rows = database.execute("""
            SELECT id, app_type, name, category,
                   CASE WHEN length(CAST(settings_config AS BLOB)) <= ? THEN settings_config END AS settings_config,
                   CASE WHEN length(CAST(meta AS BLOB)) <= ? THEN meta END AS meta
            FROM providers WHERE app_type IN ('claude', 'codex')
            ORDER BY app_type, is_current DESC, sort_index, created_at, id LIMIT ?
        """, (MAX_FIELD_BYTES, MAX_FIELD_BYTES, MAX_PROVIDERS_PER_APP * 2 + 1)).fetchall()
    counts = collections.Counter(row["app_type"] for row in rows)
    if any(value > MAX_PROVIDERS_PER_APP for value in counts.values()):
        raise InventoryError("provider_read_limit_exceeded")
    return rows


def inventory(path, query=False, timeout=10, transport=fetch_json):
    output, cache = [], {}
    for row in read_rows(path):
        identifier = row["id"]
        if not isinstance(identifier, str) or not identifier or len(identifier) > 512:
            raise InventoryError("invalid_provider_id")
        entry = {"providerId": route_id(row["app_type"], identifier), "app": row["app_type"],
                 "name": "CC Switch provider", "queryEnabled": False, "quota": unknown("not_queried")}
        try:
            usage = object_value(object_value(json.loads(row["meta"] or "{}")).get("usage_script"))
            base, key, official = settings_route(row["app_type"], row["settings_config"], row["category"])
            entry["name"] = safe_name(row["name"], [key, identifier, *[nonempty(usage.get(k)) for k in ("apiKey", "accessToken", "userId")]])
            entry["queryEnabled"] = usage.get("enabled") is True
            template = usage.get("templateType")
            entry["template"] = template if template in KNOWN_TEMPLATES else "unrecognized"
            if official:
                raise InventoryError("native_subscription_query_required")
            adapter, requests = query_plan(usage, base, key)
            entry.update({"adapter": adapter, "preflight": "ready"})
            if query:
                memo = (adapter, tuple(requests))
                if memo not in cache:
                    cache[memo] = execute_plan(adapter, requests, timeout, transport)
                entry["quota"] = cache[memo]
        except InventoryError as error:
            entry.update({"preflight": "unavailable", "quota": unknown(str(error))})
        except (json.JSONDecodeError, tomllib.TOMLDecodeError, TypeError, UnicodeError):
            entry.update({"preflight": "unavailable", "quota": unknown("invalid_configuration")})
        output.append(entry)
    return {"schemaVersion": 1, "generatedAt": stamp(), "remoteQueriesEnabled": query,
            "distinctQueries": len(cache), "providerCount": len(output),
            "counts": dict(collections.Counter(item["quota"]["classification"] for item in output)),
            "providers": output}


def self_test():
    import io
    import tempfile
    from unittest.mock import patch

    fake_key = "fixture-private-value-do-not-print"
    script = '{request:{url:"{{baseUrl}}/v1/usage",method:"GET",headers:{Authorization:"Bearer {{apiKey}}"}}}'
    usage = {"enabled": True, "code": script, "templateType": "general"}
    adapter, requests = query_plan(usage, "https://relay.invalid", fake_key)
    assert adapter == "sub2api" and requests[0][0] == "https://relay.invalid/v1/usage"
    for mutation, base in [({**usage, "baseUrl": "https://elsewhere.invalid"}, "https://relay.invalid"),
                           ({**usage, "code": script.replace("GET", "POST")}, "https://relay.invalid"),
                           ({**usage, "templateType": "custom"}, "https://relay.invalid"),
                           (usage, "http://relay.invalid")]:
        try:
            query_plan(mutation, base, fake_key)
        except InventoryError:
            pass
        else:
            raise AssertionError("unsafe request accepted")
    assert NoRedirect().redirect_request(None, None, 302, "", {}, "https://elsewhere.invalid") is None
    assert deepseek_quota({"balance_infos": [{"total_balance": "NaN"}]})["classification"] == "unknown"
    assert deepseek_quota({"balance_infos": [{"total_balance": "0"}]})["classification"] == "zero"
    assert deepseek_quota({"is_available": False, "balance_infos": [{"total_balance": "9"}]})["classification"] == "unknown"
    assert sub2api_quota({"isValid": False, "balance": 9})["classification"] == "unknown"
    assert sub2api_quota({"quota": {"limit": 0, "used": 0}})["classification"] == "unknown"
    assert sub2api_quota({"balance": 9, "quota": {"limit": 3, "used": 3}})["classification"] == "zero"
    assert combine_pools([unknown("error"), wallet(0)]) == "unknown"
    assert sub2api_quota({"rate_limits": True})["classification"] == "unknown"
    summaries = [
        wallet(2.5, "CNY"),
        deepseek_quota({"balance_infos": [{"total_balance": "2.5", "currency": "CNY"}]}),
        sub2api_quota({"quota": {"limit": 3, "used": 1}}),
        sub2api_quota({"rate_limits": [{"remaining": 2}]}),
        glm_plan_quota({"success": True, "code": 200, "data": {"limits": [
            {"type": "TOKENS_LIMIT", "usage": 100, "currentValue": 20},
            {"type": "CREDIT_LIMIT", "percentage": 30}
        ]}})
    ]
    assert all(value["classification"] == "positive" for value in summaries)
    assert summaries[0] == {"classification": "positive", "unit": "CNY"}
    encoded_summaries = json.dumps(summaries)
    assert all('"' + key + '":' not in encoded_summaries for key in ("remaining", "used", "limit", "usedPercent"))
    try:
        query_plan({**usage, "apiKey": "other-fixture-key"}, "https://relay.invalid", fake_key)
    except InventoryError as error:
        assert str(error) == "quota_key_differs_from_model_route"
    else:
        raise AssertionError("quota for another credential accepted")

    class FakeResponse(io.BytesIO):
        status = 200

    class FakeOpener:
        def __init__(self, payload):
            self.payload = payload

        def open(self, request, timeout):
            assert request.get_method() == "GET"
            assert request.full_url == "https://fixture.invalid/v1/usage"
            assert request.get_header("Authorization") == "Bearer fixture"
            if isinstance(self.payload, Exception):
                raise self.payload
            return FakeResponse(self.payload)

    certificate_error = ssl.SSLCertVerificationError(1, "private-certificate-details")
    certificate_error.verify_code = 20
    for payload, expected in [(b'{"balance":0}', "ok"), (b'not-json', "invalid_reply"),
                              (b'x' * (MAX_REPLY_BYTES + 1), "reply_too_large"),
                              (urllib.error.HTTPError("", 401, "private-server-message", {}, None), "http_error"),
                              (urllib.error.HTTPError("", 302, "private-location", {}, None), "redirect_blocked"),
                              (urllib.error.URLError(certificate_error), "tls_certificate_error"),
                              (urllib.error.URLError(ssl.SSLError(1, "private-tls-message")), "tls_handshake_error"),
                              (urllib.error.URLError(socket.gaierror(-2, "private-dns-name")), "dns_error"),
                              (urllib.error.URLError(TimeoutError("private-timeout-url")), "timeout")]:
        with patch.object(urllib.request, "build_opener", return_value=FakeOpener(payload)):
            body, result = fetch_json("https://fixture.invalid/v1/usage", "Bearer fixture", 10)
        assert result.get("reason", result["status"]) == expected
        if expected != "ok":
            assert body is None
        assert "private-" not in json.dumps(result)
        assert result["certificateRequired"] and result["hostnameVerification"]
        if expected == "tls_certificate_error":
            assert result["certificateVerifyCode"] == 20
    empty_context = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    with patch.object(ssl, "create_default_context", return_value=empty_context), \
            patch.object(ssl, "get_default_verify_paths", return_value=ssl.get_default_verify_paths()._replace(capath=None)), \
            patch.dict(os.environ, {"SSL_CERT_FILE": "fixture-explicit-ca"}):
        try:
            tls_context()
        except InventoryError as error:
            assert str(error) == "configured_tls_trust_store_empty"
        else:
            raise AssertionError("explicit trust override silently replaced")
    calls = []

    def fake_fetch(url, authorization, timeout):
        calls.append((url, authorization))
        return {"is_available": True, "balance_infos": [{"total_balance": "2.5", "currency": "CNY"}]}, {"status": "ok", "httpStatus": 200}

    with tempfile.TemporaryDirectory() as directory:
        path = pathlib.Path(directory) / "fixture.db"
        with sqlite3.connect(path) as database:
            database.execute("CREATE TABLE providers (id TEXT, app_type TEXT, name TEXT, category TEXT, settings_config TEXT, meta TEXT, is_current INTEGER, sort_index INTEGER, created_at INTEGER)")
            for app in ("claude", "codex"):
                settings = {"env": {"ANTHROPIC_BASE_URL": "https://api.deepseek.com", "ANTHROPIC_AUTH_TOKEN": fake_key}} if app == "claude" else {"auth": {"OPENAI_API_KEY": fake_key}, "config": 'base_url = "https://api.deepseek.com/v1"'}
                database.execute("INSERT INTO providers VALUES (?, ?, ?, '', ?, ?, 1, 0, 0)",
                                 ("fixture-id", app, fake_key, json.dumps(settings), json.dumps({"usage_script": {"enabled": True, "templateType": "balance"}})))
        before = path.read_bytes()
        dry = inventory(path, transport=fake_fetch)
        assert not calls and dry["distinctQueries"] == 0
        live = inventory(path, query=True, transport=fake_fetch)
        assert len(calls) == 1 and live["counts"] == {"positive": 2}
        assert path.read_bytes() == before
        encoded = json.dumps([dry, live])
        assert fake_key not in encoded and "fixture-id" not in encoded and "api.deepseek.com" not in encoded
        assert all('"' + key + '":' not in encoded for key in ("remaining", "used", "limit", "usedPercent"))
    return {"status": "passed", "checks": ["safe_get_only", "exact_origin", "redirect_refusal", "finite_numbers", "invalid_is_unknown", "zero_limit_is_unknown", "read_only_database", "credential_redaction", "memory_deduplication", "dry_run_no_network", "credential_scope_match", "fake_http_json_errors_and_size_limit", "tls_dns_timeout_error_categories", "tls_and_hostname_verification_required", "explicit_trust_override_preserved", "quota_summaries_exclude_exact_amounts_and_usage"]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", default=str(pathlib.Path.home() / ".cc-switch" / "cc-switch.db"))
    parser.add_argument("--query", action="store_true", help="Execute recognized read-only balance GETs; never execute stored JavaScript.")
    parser.add_argument("--timeout", type=int, choices=range(2, 31), default=10)
    parser.add_argument("--output", type=pathlib.Path, help="Write only the sanitized inventory; existing files are not overwritten.")
    parser.add_argument("--self-test", action="store_true", help="Run synthetic safety checks with no network or real credentials.")
    args = parser.parse_args()
    try:
        result = self_test() if args.self_test else inventory(args.db, args.query, args.timeout)
        encoded = json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False) + "\n"
        if args.output:
            with args.output.open("x", encoding="utf-8") as output:
                output.write(encoded)
            print(json.dumps({"status": "written", "providerCount": result.get("providerCount"), "counts": result.get("counts")}))
        else:
            print(encoded, end="")
    except (InventoryError, sqlite3.Error, OSError) as error:
        print(json.dumps({"status": "error", "reason": str(error) if isinstance(error, InventoryError) else type(error).__name__}))
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
