修复完成。

- 使用 `edit` 工具修改了 `stats.py`：过滤 `None`、空或全空返回 `None`、保留 0、不修改输入。
- 未修改 `cleanup.py`、`solution.py`、`test_stats.py`、`test_cleanup.py`、`existing.txt`。
- 已读取技能 `Synthetic quality protocol`（revision 1）。

实际重跑 `python3 -B -m unittest -v test_stats.py`：

```
test_all_null ... ok
test_empty ... ok
test_null_and_zero ... ok
test_signed ... ok
Ran 4 tests in 0.000s
OK
```

退出码：`0`，4 个测试全部通过。