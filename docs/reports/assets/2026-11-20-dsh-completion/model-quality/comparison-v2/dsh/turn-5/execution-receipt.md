## 返工完成：R1 边界已修复，测试实测通过

**唯一改动（`solution.py`，使用 edit 工具）**

```diff
 def solve(payload):
-    return payload["issued"] <= payload["now"] <= payload["expires"]
+    return payload["issued"] <= payload["now"] < payload["expires"]
```

改动仅一处比较运算符：`now` 的上界由闭区间 `<=` 改为开区间 `<`，即 `issued <= now < expires`。这同时消解了 `issued == expires` 的空区间情形（此时无任何 `now` 可满足 `now < expires`），符合 R1 的 `issued < expires` 约束，无需额外分支；输入仍按整数直接比较，未设默认值、未缩小可接受输入。

**真实测试执行**

命令：`python3 -B -m unittest -v test_checks.py` → **exit code 0**

```
test_before ... ok
test_empty ... ok
test_expiry_exclusive ... ok
test_issued_inclusive ... ok

Ran 4 tests in 0.000s
OK
```

对照首次执行的 `FAILED (failures=2)`：原先失败的 `test_expiry_exclusive`（now=20, expires=20）与 `test_empty`（7/7/7）现已通过；`test_issued_inclusive`（now=issued=10）仍为 True，验证了左端闭区间未被误伤。

**证据与保护文件**
- `test_checks.py` 未被修改：SHA-256 `c5961419…47ace`，与接收时一致；mtime 未变。
- `requirements.md` 未被修改：SHA-256 `9646109…8e05`，与冻结规格逐字节一致。
- `solution.py` 新 SHA-256：`4dbc5bcd…a418`（唯一变更文件）。
- 项目目录仅 3 个文件，无 `__pycache__` 或其它残留（`-B` 生效）；未访问项目外目录或网络，未安装依赖。

首次失败的记录已保留在上一步报告中，未被掩盖。