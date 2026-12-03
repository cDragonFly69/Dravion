**返工完成，R1 已修复，测试全通过。**

修改（仅 `pipeline/solution.py`，通过 edit 工具）：

```python
def solve(payload):
    issued = payload["issued"]
    now = payload["now"]
    expires = payload["expires"]
    return issued < expires and issued <= now < expires
```

- 上界改为开区间 `now < expires`（`test_expiry_exclusive` 通过）
- 新增 `issued < expires` 前置条件，空区间返回 False（`test_empty` 通过）
- 保留 `issued <= now` 的闭下界（`test_issued_inclusive`、`test_before` 仍通过）

实际测试证据：

```
python3 -B -m unittest -v test_checks.py
test_before ... ok
test_empty ... ok
test_expiry_exclusive ... ok
test_issued_inclusive ... ok
Ran 4 tests — OK, EXIT=0
```

保护文件核对：`test_checks.py` 未改动（SHA-256 `c5961419…347ace`，内容仍为接收时 4 个用例）。项目目录内无 AGENTS.md；`automation_list` 返回空，无现成自动化可复用，本轮为单次修复，未新建脚本或后台进程。