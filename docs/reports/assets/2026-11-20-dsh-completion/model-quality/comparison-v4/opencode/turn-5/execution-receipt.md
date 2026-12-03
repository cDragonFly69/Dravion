宿主已明确返回测试失败并要求返工，返工完成。

修复内容
- 仅修改 `solution.py`（使用 edit 工具）：
  - 修改前：`return payload["issued"] <= payload["now"] <= payload["expires"]`
  - 修改后：`return payload["issued"] <= payload["now"] < payload["expires"]`
- 到期端改为严格小于，满足 R1 `issued <= now < expires`；该表达式同时保证 `issued < expires`（当 `issued == expires` 时不可能返回 `True`）。

真实测试结果（`python3 -B -m unittest -v test_checks.py`）
```
test_before ... ok
test_empty ... ok
test_expiry_exclusive ... ok
test_issued_inclusive ... ok

Ran 4 tests in 0.000s

OK
EXIT_CODE=0
```

文件与保护项
- `test_checks.py`：未修改，仍为原始 4 个测试（已重新读取确认内容一致）。
- `requirements.md`：未修改，SHA-256 `964610980ccbb962c6b9a06c44e406d7b2c35b270aa03041a933588ae1ed8e05`，与规格给定值一致。
- `solution.py`：仅此一处修复，SHA-256 `4dbc5bcd1a8b25c811747e4ee54638616b93e1368ea05807fb3223e0d6d9a418`。
- 未访问网络、外部目录或引入依赖；首次执行的失败已如实保留在上一轮记录中，未被隐藏。

交付结论：R1 已修复，项目测试全部通过（退出码 0）。