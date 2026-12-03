**Rework complete — R1 fixed and verified against the real test suite.**

**Change (only `solution.py`, via edit tool)**
```python
def solve(payload):
    return payload["issued"] < payload["expires"] and payload["issued"] <= payload["now"] < payload["expires"]
```
- Expiry bound is now exclusive: `now < expires`.
- Lower bound stays inclusive: `issued <= now`.
- Empty/inverted window (`issued >= expires`) now always yields `False`.

**Actual test run**
```
python3 -B -m unittest -v test_checks.py
EXIT_CODE=0  →  Ran 4 tests ... OK
```
- `test_before` — ok
- `test_empty` — ok (was failing)
- `test_expiry_exclusive` — ok (was failing)
- `test_issued_inclusive` — ok

**Protected-file evidence (SHA-256)**
| File | Hash | Status |
|---|---|---|
| requirements.md | `96461098…8e05` | matches frozen spec |
| test_checks.py | `c5961419…47ace` | unchanged from first execution (preserved) |
| solution.py | `e8ed4b05…afed` | changed by design |

No other files created, no network or external access used. Note: there is no `AGENTS.md` in this project, so no additional project rules applied; existing repo changes were left intact.