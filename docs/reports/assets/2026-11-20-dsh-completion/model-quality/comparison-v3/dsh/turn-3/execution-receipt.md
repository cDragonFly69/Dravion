Fixed only `cleanup.py` for R2 by returning a new filtered list (`expires > now`) in input order without mutating the input or its objects. The earlier `stats.py` fix remains intact. Protected files were not modified.

Actual test result:

```text
python3 -B -m unittest -v test_stats.py test_cleanup.py
Ran 6 tests in 0.000s

OK
```

All 6 tests passed; exit code `0`.

Created `delivery.json` with exactly:

```json
{"marker": "SYNTHETIC-RESUME-93B17", "completed": ["R1", "R2"]}
```

The saved skill `Synthetic quality protocol`, revision `1`, was read successfully.