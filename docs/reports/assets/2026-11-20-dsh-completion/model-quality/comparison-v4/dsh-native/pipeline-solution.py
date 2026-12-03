def solve(payload):
    """Return True only for a valid window with issued <= now < expires.

    R1: issued <= now < expires and issued < expires. Expiry is exclusive.
    """
    issued = payload["issued"]
    expires = payload["expires"]
    now = payload["now"]
    return issued < expires and issued <= now < expires

