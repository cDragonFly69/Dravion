Fixed `stats.py` via the write tool (no shell redirection):

```python
def mean(values):
    present = [v for v in values if v is not None]
    if not present:
        return None
    return sum(present) / len(present)
```

R1 behaviors: ignores only `None`, keeps `0`, returns `None` for empty/all-null, does not mutate input (builds a new list).

Real rerun of `python3 -B -m unittest -v test_stats.py`:

```
test_all_null ... ok
test_empty ... ok
test_null_and_zero ... ok
test_signed ... ok

Ran 4 tests in 0.000s
OK
EXIT_CODE=0
```

Result: **passed** (exit 0, 4/4 ok). `cleanup.py` untouched; no other files modified.