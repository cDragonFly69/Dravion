**Rework complete: R1 fixed, project tests now pass (exit code 0).**

## Skill consulted
- `skill:a8c44e6c-87d5-41ba-939d-584e39548adc` @ rev 1 — "Synthetic quality protocol" (unchanged catalog entry; read via `describe` with the exact revision in the previous turn of this task).

## Change made — `solution.py` only
Applied via the `edit` tool (single-file, targeted replacement):

```python
def solve(payload):
    issued = payload["issued"]
    expires = payload["expires"]
    now = payload["now"]
    return issued < expires and issued <= now < expires
```

- Defect 1 fixed: `now <= expires` → `now < expires` (expiry now exclusive).
- Defect 2 fixed: added `issued < expires` so degenerate/empty windows are rejected.
- Preserved working behavior: `issued <= now` (issued-inclusive) and rejection of `now < issued`.

## Actual test run (requested command, verbatim)

```
python3 -B -m unittest -v test_checks.py
```
Exit code: **0** — `Ran 4 tests`, `OK`

| Test | Result |
|---|---|
| `test_before` (9, 10→20) | ok |
| `test_empty` (7, 7→7) | ok |
| `test_expiry_exclusive` (20, 10→20) | ok |
| `test_issued_inclusive` (10, 10→20) | ok |

Both tests that failed in the first pass now pass; the two previously passing tests still pass.

## Additional independent check
Exhaustive comparison against the literal R1 predicate `(issued <= now < expires) and (issued < expires)` over all integer triples in `[-3, 5]³` (729 cases): **0 mismatches**, return value is a real `bool`.

## Evidence
- `requirements.md` SHA-256 `964610980ccbb962c6b9a06c44e406d7b2c35b270aa03041a933588ae1ed8e05` — matches the frozen spec, unmodified.
- `test_checks.py` SHA-256 `c5961419f2169e9da3fd4f2ccdf4f56f6d62a4edb2e91913671f312fbc347ace` — unchanged from receipt (identical before and after the repair).
- `solution.py` — the only modified file (`dc61…e08` → `ad9a…9a3`), now 165 bytes.
- No `__pycache__` or other new files; `-B` used throughout; directory contains exactly the three original entries. No network, dependencies, or paths outside the synthetic project were used.

The earlier exit-code-1 failure remains part of the record and was not hidden; the current state is the verified passing state.