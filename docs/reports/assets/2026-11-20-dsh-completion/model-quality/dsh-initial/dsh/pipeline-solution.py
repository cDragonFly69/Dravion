def solve(payload):
    issued, now, expires = payload["issued"], payload["now"], payload["expires"]
    return issued < expires and issued <= now < expires

