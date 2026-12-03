返工完成，R1 已修复并通过实际测试。

**修改**（仅 `solution.py`，使用 edit 工具）
```python
def solve(payload):
    issued = payload["issued"]
    now = payload["now"]
    expires = payload["expires"]
    return issued < expires and issued <= now < expires
```
- 到期边界改为排他：`now < expires`
- 补上空区间约束：`issued < expires`
- 签发边界保持包含：`issued <= now`

**验证证据**（`python3 -B -m unittest -v test_checks.py`，退出码 0）
```
test_before .............. ok
test_empty ............... ok
test_expiry_exclusive .... ok
test_issued_inclusive .... ok
Ran 4 tests ... OK
```

**保护文件与规格完整性**（SHA-256）
- requirements.md: `96461098...ed8e05`（与冻结版本一致）
- test_checks.py: `c5961419...47ace`（与接收时一致，未改动）
- solution.py: `e0c958a1...8ddf67`（本次修复后的新版本）