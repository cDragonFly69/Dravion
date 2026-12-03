def solve(payload):
    return (
        payload["issued"] <= payload["now"]
        and payload["now"] < payload["expires"]
        and payload["issued"] < payload["expires"]
    )

