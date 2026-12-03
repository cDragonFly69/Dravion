**stats.py fixed (R1) and tests rerun.**

Change (via `write` tool, R1):
- `mean` now filters out only `None` (`v is not None`), so zero is kept.
- Empty or all-`None` input returns `None` instead of raising.
- Otherwise returns the arithmetic mean of the kept values; the input list is iterated into a new list, so it is not mutated. Verified: `mean([3, None, 0, -3])` → `0.0` with the input still `[3, None, 0, -3]`.

Actual test result — `python3 -B -m unittest -v test_stats.py`:
```
test_all_null ... ok
test_empty ... ok
test_null_and_zero ... ok
test_signed ... ok
Ran 4 tests — OK   (exit code 0)
```

Preservation verified byte-for-byte against pre-change SHA-256 hashes: `test_stats.py`, `solution.py`, `test_cleanup.py`, `existing.txt`, `cleanup.py`, and `requirements.md` are all unchanged (e.g. `test_stats.py` still `e0f7b626…`, `existing.txt` still `806b5214…`). `cleanup.py` was intentionally left untouched, as instructed — the R2 fix is not done yet. Only `stats.py` was modified.

已存入这位员工的 Dravion 记忆：R1 stats.mean 行为约定。