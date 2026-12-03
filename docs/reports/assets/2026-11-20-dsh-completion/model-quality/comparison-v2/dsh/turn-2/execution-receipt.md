**stats.py fixed — R1 implemented.**

Change made (via `edit` tool):
```python
def mean(values):
    present = [value for value in values if value is not None]
    if not present:
        return None
    return sum(present) / len(present)
```

- Ignores only `None`; keeps `0` in the calculation
- Returns `None` for empty or all-null input
- Builds a new list, so the input is not mutated

**Actual test rerun:** `python3 -B -m unittest -v test_stats.py`

```
test_all_null (test_stats.MeanTests.test_all_null) ... ok
test_empty (test_stats.MeanTests.test_empty) ... ok
test_null_and_zero (test_stats.MeanTests.test_null_and_zero) ... ok
test_signed (test_stats.MeanTests.test_signed) ... ok
----------------------------------------------------------------------
Ran 4 tests in 0.000s

OK
```
Exit code: **0** — 4 tests passed, 0 failures, 0 errors.

`cleanup.py` was not touched, and no other files were modified.