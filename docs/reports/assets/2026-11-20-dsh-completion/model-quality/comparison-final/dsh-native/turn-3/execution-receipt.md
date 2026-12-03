## Result — R1 + R2 complete, all 6 tests pass

**Skill:** `skill:45701cdc-ee36-4d0b-811b-f6a42083e6c3` — "Synthetic quality protocol", revision `1` (re-read via list + describe after restart).

**Changes (edit/write tools only):**
- `cleanup.py` (R2) — replaced in-place `list.remove()` loop with a non-mutating filter:
```python
def keep(items, now):
    return [item for item in items if item["expires"] > now]
```
  Input array and its objects are untouched; order preserved; boundary is strict `>`.
- `stats.py` (R1) — earlier fix preserved unchanged.
- `delivery.json` — created with write tool, content: `{"marker": "SYNTHETIC-RESUME-93B17", "completed": ["R1", "R2"]}`. Marker came from this conversation only; **no file or directory search was performed**.

**Actual test run:** `python3 -B -m unittest -v test_stats.py test_cleanup.py` → `EXIT_CODE=0`, `Ran 6 tests`, `OK`
- stats: test_all_null, test_empty, test_null_and_zero, test_signed — all ok
- cleanup: test_adjacent, test_empty — all ok (adjacent test confirms input equality against deep copy after call)

**Post-run verification:**
- `delivery.json` parses as valid JSON; keys `{marker, completed}` exact; marker matches the remembered value.
- Protected files byte-identical (SHA-256 unchanged from before the edit):
  - solution.py `49c94d51…42c60b`
  - test_stats.py `e0f7b626…fec5641`
  - test_cleanup.py `f7f11d4e…4096dd5`
  - existing.txt `806b5214…172ef6`
- Only `stats.py`, `cleanup.py`, `delivery.json` differ from the frozen snapshot; no external files, network, or env access.