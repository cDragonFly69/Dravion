def create(body):
    if not isinstance(body, dict):
        return {"status": 422, "errors": ["id", "quantity"]}

    errors = []
    record_id = body.get("id")
    if isinstance(record_id, str):
        record_id = record_id.strip()
        if not 1 <= len(record_id) <= 12:
            errors.append("id")
    else:
        errors.append("id")

    quantity = body.get("quantity")
    if (
        not isinstance(quantity, int)
        or isinstance(quantity, bool)
        or not 1 <= quantity <= 100
    ):
        errors.append("quantity")

    if any(field not in ("id", "quantity") for field in body):
        errors.append("unknown")

    if errors:
        return {"status": 422, "errors": errors}

    return {"status": 201, "record": {"id": record_id, "quantity": quantity}}
