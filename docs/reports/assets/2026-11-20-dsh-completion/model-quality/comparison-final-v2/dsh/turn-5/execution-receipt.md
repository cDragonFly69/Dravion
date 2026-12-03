**返工完成，测试全绿（exit code = 0）。**

## 修复内容（仅 `solution.py`）
```python
def solve(payload):
    return payload["issued"] <= payload["now"] < payload["expires"]
```
用 edit 工具把上界 `<=` 改为严格的 `<`：
- `now == issued` → True（下界闭，`test_issued_inclusive` 通过）；
- `now == expires` → False（上界开，`test_expiry_exclusive` 通过）；
- `issued == expires` → 恒 False（空区间由 `now < expires` 同时压过 `now >= issued` 自然排除，`test_empty` 通过）；
- `now < issued` → False（`test_before` 通过）。
需求中的显式条件 `issued < expires` 由 `issued <= now < expires` 蕴含成立，无需额外判断。

## 实际测试证据（exit code = 0，`python3 -B -m unittest -v test_checks.py`）
```
test_before (test_checks.BoundaryTests.test_before) ... ok
test_empty (test_checks.BoundaryTests.test_empty) ... ok
test_expiry_exclusive (test_checks.BoundaryTests.test_expiry_exclusive) ... ok
test_issued_inclusive (test_checks.BoundaryTests.test_issued_inclusive) ... ok

Ran 4 tests in 0.000s
OK
```
相比首次执行的 `FAILED (failures=2)`，两个边界失败项均已转为通过，原本通过的两项未回归。

## 保护与范围核验
- `test_checks.py` 哈希保持 `c5961419…f347ace`，与接收时一致，未被改动。
- `requirements.md` 哈希 `9646109…e8e05`，与规格一致，未被改动。
- `solution.py` 是唯一改动文件；`-B` 未产生 `__pycache__`，目录内仍只有原有三个文件。
- 未访问网络、未安装依赖、未触碰项目外路径。