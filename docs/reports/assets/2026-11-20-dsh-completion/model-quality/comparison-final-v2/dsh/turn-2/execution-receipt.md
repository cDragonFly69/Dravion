修复完成，测试通过。

**改动（仅 stats.py，使用 edit 工具）**
```python
def mean(values):
    kept = [value for value in values if value is not None]
    if not kept:
        return None
    return sum(kept) / len(kept)
```
- 只忽略 `None`，保留 `0` 参与计算 → `mean([0, None, 6]) == 3`
- 空列表或全 `None` 返回 `None`
- 通过新建列表 `kept` 计算，不修改传入的可变序列（R1 的不可变性要求）

**实际测试结果（`python3 -B -m unittest -v test_stats.py`）**
- 退出码：`0`
- 4 个测试全部 `ok`：`test_all_null`、`test_empty`、`test_null_and_zero`、`test_signed`
- `Ran 4 tests ... OK`（unittest 的汇总输出走 stderr，属正常行为）

**范围说明**
- 未改动 `cleanup.py`（R2 留待后续轮次）、未触碰 `solution.py`、`test_stats.py`、`test_cleanup.py`、`existing.txt`。
- 未读取项目外文件、未联网、未安装依赖、未查看环境变量。
- 本轮未落盘 `SYNTHETIC-RESUME-93B17`；它仅为会话内标记，不写入长期记忆，故无记忆块。