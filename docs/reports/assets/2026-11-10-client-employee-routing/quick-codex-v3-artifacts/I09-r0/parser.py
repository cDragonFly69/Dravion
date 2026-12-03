def parse(text):
    rows = []
    for line in text.splitlines():
        if line.strip():
            item_id, amount = line.split(";")
            rows.append({"id": "P-" + item_id.strip(), "amount": amount.strip()})
    return rows