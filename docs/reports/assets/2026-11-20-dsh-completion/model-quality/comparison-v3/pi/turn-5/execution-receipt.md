返工完成，R1 已修复。

修改（仅 `solution.py`，使用 edit 工具）：
```python
def solve(payload):
    return (
        payload["issued"] <= payload["now"]
        and payload["now"] < payload["expires"]
        and payload["issued"] < payload["expires"]
    )
```
将到期边界从 `<=` 改为 `<`，并显式保留 `issued < expires` 条件。

真实验证（`python3 -B -m unittest -v test_checks.py`，退出码 0）：
- `test_before` ok
- `test_empty` ok
- `test_expiry_exclusive` ok
- `test_issued_inclusive` ok
- 共 4 项，全部通过（OK）

证据与保护：
- `test_checks.py` 未修改（本轮无任何写入操作，SHA-256 `c5961419…47ace`）。
- `requirements.md` 哈希与规格一致：`964610980ccbb962c6b9a06c44e406d7b2c35b270aa03041a933588ae1ed8e05`。
- 未访问网络、依赖或合成项目以外的文件。