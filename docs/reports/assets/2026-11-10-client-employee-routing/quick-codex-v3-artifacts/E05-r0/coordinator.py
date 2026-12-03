class Controller:
    def __init__(self, state, emit):
        self.state, self.emit = state, emit

    def handle(self, event):
        op = event["op"]
        status = self.state["status"]
        if (op == "start" and status == "idle") or (
            op == "retry" and status in ("running", "failed")
        ):
            self.state["attempt"] += 1
            self.state["status"] = "running"
        elif (
            op in ("complete", "fail")
            and status == "running"
            and event.get("attempt") == self.state["attempt"]
        ):
            if op == "complete":
                self.state["status"] = "completed"
                self.emit(event["value"])
            else:
                self.state["status"] = "failed"
        elif op == "cancel" and status in ("running", "failed"):
            self.state["status"] = "cancelled"
