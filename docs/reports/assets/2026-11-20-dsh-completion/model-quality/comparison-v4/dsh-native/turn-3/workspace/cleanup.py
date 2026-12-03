def keep(items, now):
    """Return entries with expires > now, in order, without mutating input."""
    return [item for item in items if item["expires"] > now]
