Fixed `stats.py` for R1 using the edit tool:

```python
def mean(values):
    present = [value for value in values if value is not None]
    if not present:
        return None
    return sum(present) / len(present)
```

Actual test command:

```text
python3 -B -m unittest -v test_stats.py
```

Result: **PASS** — exit code **0**, 4 tests run, all OK (`test_all_null`, `test_empty`, `test_null_and_zero`, `test_signed`).

`cleanup.py` was not modified. SHA-256 hashes of `solution.py`, `test_stats.py`, `test_cleanup.py`, `existing.txt`, and `requirements.md` are unchanged from the pre-edit baseline. No other files were created or modified.