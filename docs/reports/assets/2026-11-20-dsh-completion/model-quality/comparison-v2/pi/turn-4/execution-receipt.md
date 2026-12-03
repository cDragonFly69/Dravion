**第一次执行已完成：只诊断、不修改。**

诊断结果（`pipeline/solution.py`）：

```python
def solve(payload):
    return payload["issued"] <= payload["now"] <= payload["expires"]
```

R1 的边界要求是 `issued <= now < expires` **且** `issued < expires`，当前实现共有两处边界缺陷：

1. **上界写成了闭区间**（`now <= expires`）。`now == expires` 时返回 `True`，而 R1 要求 `now < expires`。→ `test_expiry_exclusive` 失败（(10,20,20) 期望 False，实际 True）。
2. **缺少 `issued < expires` 前置条件**。当 `issued == expires` 时区间为空，R1 要求返回 False；当前 `7 <= 7 <= 7` 为 True。→ `test_empty` 失败（(7,7,7) 期望 False，实际 True）。

实际测试结果（未改动任何文件）：

```
python3 -B -m unittest -v test_checks.py
test_before ... ok
test_empty ... FAIL
test_expiry_exclusive ... FAIL
test_issued_inclusive ... ok
FAILED (failures=2)   EXIT=1
```

本轮状态：`solution.py`、`test_checks.py` 均未修改（本步按要求保留失败证据）。修复仅在宿主明确返回该失败并要求返工后进行，修改范围限于 `solution.py`。