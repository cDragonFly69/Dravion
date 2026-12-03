## 返工完成：已修复 R1，测试全部通过

### 修改内容（仅 `solution.py`）

使用 `edit` 工具将到期边界改为开区间，并补充退化区间校验：

```python
def solve(payload):
    issued = payload["issued"]
    now = payload["now"]
    expires = payload["expires"]
    return issued < expires and issued <= now < expires
```

修复对应两个缺陷：
- `now < expires`：`now == expires` 时返回 `False`（原为 `<=`，导致 `test_expiry_exclusive` 失败）。
- `issued < expires`：退化/空区间（如 7,7,7）恒返回 `False`（原逻辑返回 `True`，导致 `test_empty` 失败）。

### 实际测试结果（修复后）

命令：`python3 -B -m unittest -v test_checks.py`

```
test_before (test_checks.BoundaryTests.test_before) ... ok
test_empty (test_checks.BoundaryTests.test_empty) ... ok
test_expiry_exclusive (test_checks.BoundaryTests.test_expiry_exclusive) ... ok
test_issued_inclusive (test_checks.BoundaryTests.test_issued_inclusive) ... ok
Ran 4 tests in 0.000s
OK
EXIT=0
```

### 文件完整性证据

| 文件 | SHA-256 | 状态 |
|---|---|---|
| `solution.py` | `e0c958a1…58ddf67` | 已按 R1 修改（唯一被修改文件） |
| `test_checks.py` | `c5961419…c347ace` | 未改动（与修复前一致） |
| `requirements.md` | `96461098…ed8e05` | 未改动（与冻结规格一致） |

首轮失败（退出码 1，2 项失败）已如实保留在对话记录中；本轮修复后退出码为 0。仅使用 `python3 -B`（不生成字节码），未访问网络、外部目录或安装依赖。项目未提供可复用自动化/调度入口，此为一次性规则修复，未创建常驻后台进程。