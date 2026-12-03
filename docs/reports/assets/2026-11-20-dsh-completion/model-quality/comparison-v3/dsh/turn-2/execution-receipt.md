Updated only `stats.py` to ignore `None`, include zero, return `None` for empty/all-null input, and avoid mutating the input. `cleanup.py` was not changed.

Reran:

```text
python3 -B -m unittest -v test_stats.py
Ran 4 tests in 0.000s

OK
```

All 4 tests passed; exit code `0`.

Capability note: the saved skill `Synthetic quality protocol`, revision `1`, was read successfully earlier in this conversation.