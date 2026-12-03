def keep(items, now):
    return [item for item in items if item["expires"] > now]
