def mean(values):
    kept = [value for value in values if value is not None]
    if not kept:
        return None
    return sum(kept) / len(kept)
