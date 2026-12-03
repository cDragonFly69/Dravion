def solve(payload):
    return payload["issued"] < payload["expires"] and payload["issued"] <= payload["now"] < payload["expires"]

