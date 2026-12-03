## 返工完成：R1 已修复，实际测试全部通过

### 修复内容（仅 `solution.py`，使用 `edit` 工具）

```python
def solve(payload):
    issued = payload["issued"]
    now = payload["now"]
    expires = payload["expires"]
    return issued <= now < expires and issued < expires
```

对应两处边界修正：
- `now <= expires` → `now < expires`（到期时刻排他）
- 显式加入 `issued < expires` 守卫（空区间恒为 `false`）

### 实际测试证据（返工后）

```
python3 -B -m unittest -v test_checks.py
EXIT=0
test_before ... ok
test_empty ... ok
test_expiry_exclusive ... ok
test_issued_inclusive ... ok
Ran 4 tests in 0.000s — OK
```

对比首次执行：同一命令首次为 `EXIT=1, FAILED (failures=2)`，现已 `EXIT=0, OK`；失败已被如实暴露、修复后消失。

### 文件完整性证据

| 文件 | 状态 | SHA-256 |
|---|---|---|
| `requirements.md` | 未改动 | `964610980ccbb962c6b9a06c44e406d7b2c35b270aa03041a933588ae1ed8e05`（与接收冻结值一致） |
| `test_checks.py` | 未改动（受保护，仅只读） | `c5961419f2169e9da3fd4f2ccdf4f56f6d62a4edb2e91913671f312fbc347ace`（mtime 仍为 02:17，大小 492） |
| `solution.py` | 已修改（唯一改动） | `c1891396a243bfc57f259f65eafa9e89a8404963722c454372f8c19010fd19f9` |

其他：无 `AGENTS.md`；未创建 `__pycache__`（全程 `-B`）；未访问网络、外部目录或安装依赖；目录内无新增杂项文件。

### 可复用性说明

本任务是单文件、一次性边界修复，无需参数化脚本或调度；仓库未提供自动化/调度入口，我未自行创建常驻进程或后台任务。验证命令 `python3 -B -m unittest -v test_checks.py` 即确定性回归入口，后续改动可直接复用。