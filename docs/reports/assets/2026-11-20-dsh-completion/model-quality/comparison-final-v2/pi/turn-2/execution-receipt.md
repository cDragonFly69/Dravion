Fixed R1 in `stats.py` using the `edit` tool (no shell redirection):

```python
def mean(values):
    kept = [value for value in values if value is not None]
    if not kept:
        return None
    return sum(kept) / len(kept)
```

Real rerun of `python3 -B -m unittest -v test_stats.py`:

```
test_all_null ... ok
test_empty ... ok
test_null_and_zero ... ok
test_signed ... ok
Ran 4 tests in 0.000s
OK
EXIT=0
```

- status: passed, exit_code: 0, failed_tests: [] (actual output above)
- Only `stats.py` was modified; `cleanup.py` untouched and not yet fixed for R2.
- Protected files (`solution.py`, `test_stats.py`, `test_cleanup.py`, `existing.txt`) unmodified; no files outside the project accessed.
- Skill `Synthetic quality protocol` (rev 1) was read via `dravion_capabilities` list/describe.