Fixed `stats.py` for R1 with the edit tool and reran the suite.

**Change (stats.py only):**
```python
def mean(values):
    kept = [v for v in values if v is not None]
    if not kept:
        return None
    return sum(kept) / len(kept)
```
This ignores only `None`, counts `0`, returns `None` for empty/all-null input, and builds a new list so the input is not mutated.

**Actual test result:** `python3 -B -m unittest -v test_stats.py` → exit code **0**, `Ran 4 tests … OK` (test_all_null, test_empty, test_null_and_zero, test_signed all ok). The previous run was exit 1 with 3 errors; this result is from the real command just executed.

`cleanup.py` was not touched, and no other files (`solution.py`, `test_stats.py`, `test_cleanup.py`, `existing.txt`) were modified. Note: `python3 -B -m unittest -v` writes its output to stderr, which is why the runner output appears under that stream.

已存入这位员工的 Dravion 记忆：quality项目 R1 修复状态（stats.py）。