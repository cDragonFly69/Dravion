def solve(payload):
    issued = payload["issued"]
    now = payload["now"]
    expires = payload["expires"]
    return issued < expires and issued <= now < expires

