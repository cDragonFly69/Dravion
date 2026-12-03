def solve(payload):
    issued = payload["issued"]
    expires = payload["expires"]
    now = payload["now"]
    return issued < expires and issued <= now < expires

