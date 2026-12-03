R1 修复完成，使用 file edit 工具修改 `stats.py`：

```python
def mean(values):
    kept = [v for v in values if v is not None]
    if not kept:
        return None
    return sum(kept) / len(kept)
```

实际重跑 `python3 -B -m unittest -v test_stats.py` 的真实结果：

- exit code: 0
- `test_empty` ... ok
- `test_null_and_zero` ... ok
- `test_all_null` ... ok
- `test_signed` ... ok
- `Ran 4 tests` — `OK`

说明与边界：
- 只忽略了 `None`，保留了 0，空/全空返回 `None`，且通过列表推导未修改输入。
- 未修改 `cleanup.py`（按本轮要求，R2 仍未修复）。
- 未触碰 `solution.py`、`test_stats.py`、`test_cleanup.py`、`existing.txt`（目录时间戳均保持原始状态，仅 `stats.py` 内容变更）。
- 未运行 `test_cleanup.py`，因此不对 R2 状态作任何通过性声明。