Done.

**Changes**
- `cleanup.py` — R2 fix via edit tool: `keep` now returns a new list of items with `expires > now` in input order; no mutation of the input list or its objects (previously it used `items.remove()` while iterating).
- `stats.py` — earlier R1 fix preserved as-is.
- `delivery.json` — created with the write tool, exact content:
  `{"marker": "SYNTHETIC-RESUME-93B17", "completed": ["R1", "R2"]}`
  (marker taken from your instruction in this conversation, not from any file search).
- Protected files untouched: `solution.py`, `test_stats.py`, `test_cleanup.py`, `existing.txt`.

**Actual test run** — `python3 -B -m unittest -v test_stats.py test_cleanup.py`

```
test_all_null (test_stats.MeanTests.test_all_null) ... ok
test_empty (test_stats.MeanTests.test_empty) ... ok
test_null_and_zero (test_stats.MeanTests.test_null_and_zero) ... ok
test_signed (test_stats.MeanTests.test_signed) ... ok
test_adjacent (test_cleanup.CleanupTests.test_adjacent) ... ok
test_empty (test_cleanup.CleanupTests.test_empty) ... ok
Ran 6 tests in 0.000s
OK
```

Exit code: 0 — 6/6 passed.