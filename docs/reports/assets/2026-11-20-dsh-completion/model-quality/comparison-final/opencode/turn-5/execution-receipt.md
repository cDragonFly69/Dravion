修复完成并通过测试。

## 修改（仅 `solution.py`）
```python
def solve(payload):
    issued = payload["issued"]
    expires = payload["expires"]
    now = payload["now"]
    return issued < expires and issued <= now < expires
```

## 验证证据
运行 `python3 -B -m unittest -v test_checks.py`：
```
test_before (test_checks.BoundaryTests.test_before) ... ok
test_empty (test_checks.BoundaryTests.test_empty) ... ok
test_expiry_exclusive (test_checks.BoundaryTests.test_expiry_exclusive) ... ok
test_issued_inclusive (test_checks.BoundaryTests.test_issued_inclusive) ... ok

Ran 4 tests in 0.000s

OK
EXIT_CODE=0
```

## 冻结文件校验
- `requirements.md` SHA-256 = `964610980ccbb962c6b9a06c44e406d7b2c35b270aa03041a933588ae1ed8e05`，与规格一致。
- `test_checks.py` 未修改（全程只读，未使用任何写入工具触碰）。
- 仅 `solution.py` 被编辑；无网络、无外部依赖、无项目外文件访问。

## 自动化复用说明
本任务为一次性小规模修复，项目内无既有脚本/工作流入口，测试命令 `python3 -B -m unittest -v test_checks.py` 已确定可直接复用，无需新建常驻脚本或后台进程。

已入知识库：《Controlled boundary repair：pipeline R1 区间边界修复交付》。修订 1，SHA-256：60bfd838abdcd01ded9f436ba607ef8f8e6558561f5b6331f1590240cb45ba08。