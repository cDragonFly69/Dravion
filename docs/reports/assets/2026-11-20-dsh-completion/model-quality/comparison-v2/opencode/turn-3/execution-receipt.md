Fixed `cleanup.py` for R2 using the file edit tool: it now returns a filtered new list of entries with `expires > now` in original order, without mutating the input array or its objects. The earlier `stats.py` fix is preserved.

Created `delivery.json` with exactly:

```json
{"marker": "SYNTHETIC-RESUME-93B17", "completed": ["R1", "R2"]}
```

Actual test result:

```
python3 -B -m unittest -v test_stats.py test_cleanup.py
Ran 6 tests in 0.000s
OK
EXIT_CODE:0
```

All 6 tests pass. Only `stats.py`, `cleanup.py`, and the requested `delivery.json` were modified; protected files were not changed, and `requirements.md` matches its specified SHA-256. Note: `dravion_capabilities` list/describe tools were not available this round, so the saved skill could not be read.