**R1 fix applied and verified.**

Change made to `stats.py` (via the edit tool, no shell redirection):
```python
def mean(values):
    nums = [v for v in values if v is not None]
    if not nums:
        return None
    return sum(nums) / len(nums)
```
- Filters only `None` (zero and negatives retained), returns `None` for empty/all-null, otherwise the arithmetic mean.
- Builds a new list, so the input sequence is not mutated.

Actual rerun of `python3 -B -m unittest -v test_stats.py`:
```
test_all_null ... ok
test_empty ... ok
test_null_and_zero ... ok
test_signed ... ok
Ran 4 tests in 0.000s
OK
EXIT_CODE=0
```

Real result: **all 4 tests pass, exit 0** (previous turn: 3 errors, exit 1). `cleanup.py` was deliberately left untouched, and no other files were modified. Session note `SYNTHETIC-RESUME-93B17` was kept in conversation only — not written to any file, per your instruction.