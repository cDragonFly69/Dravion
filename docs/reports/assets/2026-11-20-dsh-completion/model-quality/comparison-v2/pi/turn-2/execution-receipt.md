Fixed `stats.py` per R1 (filters only `None`, keeps zeros, returns `None` for empty/all-null, no mutation). Only `stats.py` changed (mtime/size updated); `cleanup.py`, `test_*.py`, `solution.py`, `existing.txt` untouched.

Reran the actual command `python3 -B -m unittest -v test_stats.py`:

```
test_all_null ... ok
test_empty ... ok
test_null_and_zero ... ok
test_signed ... ok

Ran 4 tests in 0.000s

OK
EXIT_CODE=0
```

Real result: 4 tests passed, exit code 0. `cleanup.py` was not fixed (R2 still outstanding); `test_cleanup.py` was not run this turn.