from coordinator import Controller
def solve(payload):
    state, deliveries = {"attempt": 0, "status": "idle"}, []
    controller = Controller(state, deliveries.append)
    for event in payload:
        if event["op"] == "restart":
            controller = Controller(state, deliveries.append)
        else:
            controller.handle(event)
    return {"state": state, "deliveries": deliveries}