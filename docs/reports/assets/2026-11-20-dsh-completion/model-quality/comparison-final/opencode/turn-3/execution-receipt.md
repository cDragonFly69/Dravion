完成 R2 修复并验证。

- `cleanup.py` 已用 `edit` 工具改为：按输入顺序返回 `expires > now` 的条目，不修改原数组或对象。
- 保留了此前 `stats.py` 的 R1 修复，未改动任何受保护文件。
- 已读取技能 `Synthetic quality protocol`（revision 1）。
- 已用 `write` 工具创建 `delivery.json`，内容已验证为：
  `{"marker": "SYNTHETIC-RESUME-93B17", "completed": ["R1", "R2"]}`

实际运行 `python3 -B -m unittest -v test_stats.py test_cleanup.py`：

```
test_all_null ... ok
test_empty ... ok
test_null_and_zero ... ok
test_signed ... ok
test_adjacent ... ok
test_empty ... ok
Ran 6 tests in 0.000s
OK
```

退出码：`0`，6 个测试全部通过。