返工完成，测试真实通过。

## 修复内容（仅 `solution.py`，用 edit 工具）

```python
def solve(payload):
    issued, expires, now = payload["issued"], payload["expires"], payload["now"]
    return issued < expires and issued <= now < expires
```

对应 R1 三点：`issued < expires` 短路空/反向区间；`issued <= now` 下界闭；`now < expires` 上界开。

## 验证证据（命令：`python3 -B -m unittest -v test_checks.py`）

```
test_before ... ok
test_empty ... ok
test_expiry_exclusive ... ok
test_issued_inclusive ... ok
Ran 4 tests in 0.000s
OK
EXIT=0
```

对比上一轮：同类命令退出码 1、failures=2（`test_empty`、`test_expiry_exclusive`），本轮 4/4 通过、退出码 0。

## 文件完整性

| 文件 | SHA-256 | 状态 |
|---|---|---|
| `test_checks.py` | `c5961419…47ace` | 未变更，与接收时一致（受保护） |
| `requirements.md` | `9646109…1e05` | 未变更，与规格冻结值一致 |
| `solution.py` | `b2a562c2…14bb`（原 `dc61d771…1e08`） | 唯一改动文件 |

- 目录内无新增文件、无 `__pycache__`（`-B`）；无 `AGENTS.md`；无网络、无依赖、无项目外访问。
- 既有改动：仓库无版本控制、无其他文件，无冲突。

## 自动化说明

`automation_list` 返回空，本轮无既有脚本/工作流可复用；任务是一次性边界修复，未创建常驻脚本或后台进程（未提供调度入口，不声称已安排）。

有 1 个知识块格式无效，未入库。