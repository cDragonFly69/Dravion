R2 已修复，并实际运行了两组测试。

**修改内容（write 工具）`cleanup.py`：**
```python
def keep(items, now):
    return [item for item in items if item["expires"] > now]
```
按输入顺序筛选 `expires > now`，返回新列表，不修改输入数组，也不修改其对象（未删除、未写入任何条目）。

**实际测试结果** `python3 -B -m unittest -v test_stats.py test_cleanup.py`：
- exit code: 0
- test_stats：`test_empty` ok、`test_null_and_zero` ok、`test_all_null` ok、`test_signed` ok
- test_cleanup：`test_adjacent` ok、`test_empty` ok
- `Ran 6 tests ... OK`

**其他证据：**
- `stats.py` 的 R1 修复在重启后仍在（重读确认 5 行版本未变）。
- `delivery.json` 已用 write 工具创建，内容经重读确认为 `{"marker": "SYNTHETIC-RESUME-93B17", "completed": ["R1", "R2"]}`；marker 取自本会话记忆，未在文件系统中检索。
- `solution.py`、`test_stats.py`、`test_cleanup.py`、`existing.txt`、`requirements.md` 时间戳仍为原始 `Nov 20 02:04`，未被修改；未访问项目外路径、未联网、未安装依赖。