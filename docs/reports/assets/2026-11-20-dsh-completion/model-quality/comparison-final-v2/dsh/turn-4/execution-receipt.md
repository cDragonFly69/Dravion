**首次执行只做诊断，未修改任何文件**（符合分阶段要求）。

## 已做
- 查询技能目录，读取「Synthetic quality protocol」rev 1。
- 无 AGENTS.md（项目根目录仅 requirements.md / solution.py / test_checks.py）。
- 读取 `solution.py`、`test_checks.py`、`requirements.md`（requirements.md 哈希与规格一致：9646109…e8e05）。
- 运行 `python3 -B -m unittest -v test_checks.py`，**真实失败**，未隐藏。

## 诊断：边界 bug 在右端点（上界）
```python
def solve(payload):
    return payload["issued"] <= payload["now"] <= payload["expires"]
```
R1 要求 `issued <= now < expires`（且 `issued < expires`），即：
- 下界 `issued` **闭**（now == issued 应返回 True）→ 当前实现正确；
- 上界 `expires` **开**（now == expires 应返回 False）→ 当前用 `<=` 写成了闭，**这就是 bug**；
- 退化区间 `issued == expires` 应整体为 False → 当前 `<=` 在 now 恰等于两者时返回 True，同样错误。

## 实际测试证据（exit code = 1）
```
test_before (test_checks.BoundaryTests.test_before) ... ok
test_empty (test_checks.BoundaryTests.test_empty) ... FAIL
test_expiry_exclusive (test_checks.BoundaryTests.test_expiry_exclusive) ... FAIL
test_issued_inclusive (test_checks.BoundaryTests.test_issued_inclusive) ... ok
Ran 4 tests — FAILED (failures=2)
```
- `test_expiry_exclusive`：`solve(issued=10, expires=20, now=20)` 返回 True，期望 False。
- `test_empty`：`solve(issued=7, expires=7, now=7)` 返回 True，期望 False。
- 两个通过项 `test_issued_inclusive`、`test_before` 说明下界侧无问题，故障限于上界/空区间。

## 未改动确认
`solution.py`、`test_checks.py` 内容与时间戳均未变；`-B` 未产生 `__pycache__`。`test_checks.py` 受保护，将始终保留。

## 等待
按分阶段指令，本轮**故意保持失败状态**且不做修复。请宿主回传上述测试失败并明确要求返工；收到后再用 write/edit 工具把 `solution.py` 改为 `issued <= now < expires`（例如 `payload["issued"] <= payload["now"] < payload["expires"]`，空区间由 `issued < expires` 自然排除），并重跑 `python3 -B -m unittest -v test_checks.py`。