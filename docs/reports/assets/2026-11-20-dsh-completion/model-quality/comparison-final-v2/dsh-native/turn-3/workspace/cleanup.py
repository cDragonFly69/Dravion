def keep(items, now):
    return [dict(item) for item in items if item["expires"] > now]
