def solve(payload):
    return payload["issued"] <= payload["now"] < payload["expires"]

