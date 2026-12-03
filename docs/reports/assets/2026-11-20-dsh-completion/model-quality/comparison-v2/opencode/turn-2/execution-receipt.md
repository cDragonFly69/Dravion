Fixed `stats.py` using the file edit tool. It now filters out only `None`, includes zeros, returns `None` for empty/all-null input, and does not mutate the input.

Real test result:

```
python3 -B -m unittest -v test_stats.py
Ran 4 tests in 0.000s
OK
EXIT_CODE:0
```

All four tests pass. Only `stats.py` was modified; `cleanup.py` was not changed. `requirements.md` SHA-256 matches the specified `c83ccd97…c24d6a3`.

Note: `dravion_capabilities` list/describe tools were not available in this round, so the saved skill could not be read.