## 返工完成：R1 边界修复并通过实际测试

**收到宿主失败证据**（退出码 1，`test_empty`、`test_expiry_exclusive` 两项失败）后，本轮按分阶段要求执行返工。

### 修改内容（仅 `solution.py`，使用 edit 工具）
```python
def solve(payload):
    issued, now, expires = payload["issued"], payload["now"], payload["expires"]
    return issued <= now < expires and issued < expires
```
- 过期边界改为**排他**：`now < expires`（原为 `<=`）；
- 显式保留**空区间约束** `issued < expires`（链式比较本身已蕴含，此处按 R1 字面显式表达）；
- 下界保持**包含**：`issued <= now`。

### 实际测试证据
```
python3 -B -m unittest -v test_checks.py
test_before ... ok
test_empty ... ok
test_expiry_exclusive ... ok
test_issued_inclusive ... ok
Ran 4 tests in 0.000s
OK
EXIT=0
```

### 额外边界抽查（`-B` 内联，未落盘）
| 场景 | issued/expires/now | 结果 |
|---|---|---|
| 下界包含 | 10/20/10 | True ✓ |
| 窗口内 | 10/20/19 | True ✓ |
| 过期排他 | 10/20/20 | False ✓ |
| 空区间 | 7/7/7 | False ✓ |
| 早于生效 | 10/20/9 | False ✓ |
| 反向区间（now 居中 / 等于 issued） | 20/10/15、20/10/20 | 均 False ✓ |

`ALL_EXTRA_CASES_PASS = True`，退出码 0。

### 文件保全核验（SHA-256）
| 文件 | 编辑前 | 编辑后 | 结论 |
|---|---|---|---|
| `solution.py` | `dc61d7…` | `943677…` | 唯一被修改文件 |
| `test_checks.py` | `c59614…` | `c59614…` | **未改动** |
| `requirements.md` | `964610…`（与规格 SHA 一致） | `964610…` | 未改动 |

目录内仅 3 个原始文件，无 `__pycache__`、无新增产物；未访问网络、外部目录或安装依赖。第一轮的失败已如实保留在会话记录中，未被隐藏或回填。