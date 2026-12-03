def solve(payload):
    issued, now, expires = payload["issued"], payload["now"], payload["expires"]
    return issued <= now < expires and issued < expires

