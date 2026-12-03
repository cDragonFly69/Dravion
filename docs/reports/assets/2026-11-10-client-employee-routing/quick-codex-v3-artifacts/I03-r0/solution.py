import copy
from endpoint import create
def solve(payload):
    original = copy.deepcopy(payload)
    responses = [create(body) for body in payload]
    return {"responses": responses, "unchanged": payload == original}