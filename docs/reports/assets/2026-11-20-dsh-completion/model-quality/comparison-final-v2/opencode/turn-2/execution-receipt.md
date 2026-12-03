Fixed `stats.py` for R1 using the edit tool only:

```python
def mean(values):
    filtered = [value for value in values if value is not None]
    if not filtered:
        return None
    return sum(filtered) / len(filtered)
```

- Ignores `None`, includes `0`, returns `None` for empty/all-null input, and does not mutate the input.
- No other files were modified; `cleanup.py` was intentionally not fixed.
- Re-read the saved skill "Synthetic quality protocol" (revision 1) before editing.

Actual rerun of `python3 -B -m unittest -v test_stats.py`:

```
test_all_null (test_stats.MeanTests.test_all_null) ... ok
test_empty (test_stats.MeanTests.test_empty) ... ok
test_null_and_zero (test_stats.MeanTests.test_null_and_zero) ... ok
test_signed (test_stats.MeanTests.test_signed) ... ok

----------------------------------------------------------------------
Ran 4 tests in 0.000s

OK
```

Result: 4/4 passed, exit code 0.