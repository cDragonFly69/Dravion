Fixed `stats.py` with the edit tool (R1: filters only `None`, keeps zeros, returns `None` for empty/all-null, does not mutate input). Only `stats.py` was modified; `cleanup.py`, `solution.py`, `test_stats.py`, `test_cleanup.py`, `existing.txt` untouched.

Actual rerun:

```
test_all_null (test_stats.MeanTests.test_all_null) ... ok
test_empty (test_stats.MeanTests.test_empty) ... ok
test_null_and_zero (test_stats.MeanTests.test_null_and_zero) ... ok
test_signed (test_stats.MeanTests.test_signed) ... ok
Ran 4 tests in 0.000s
OK
```

Exit code: 0 (passed). `cleanup.py` (R2) not yet fixed, as instructed.