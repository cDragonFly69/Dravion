def mean(values):
    """Arithmetic mean of non-None values; None if no numeric values."""
    kept = [v for v in values if v is not None]
    if not kept:
        return None
    return sum(kept) / len(kept)
