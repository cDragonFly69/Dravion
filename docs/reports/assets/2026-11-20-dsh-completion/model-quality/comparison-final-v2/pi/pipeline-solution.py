def solve(payload):
    issued, expires, now = payload["issued"], payload["expires"], payload["now"]
    return issued < expires and issued <= now < expires

