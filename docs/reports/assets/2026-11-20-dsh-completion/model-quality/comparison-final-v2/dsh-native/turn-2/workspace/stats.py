def mean(values):
    present = [v for v in values if v is not None]
    if not present:
        return None
    return sum(present) / len(present)
