def solve(payload):
    issued = payload["issued"]
    now = payload["now"]
    expires = payload["expires"]
    return issued <= now < expires and issued < expires

