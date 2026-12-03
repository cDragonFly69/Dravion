## 返工完成：R1 已修复并通过实际测试

### 修改内容（仅 `solution.py`）
返工前：
```python
def solve(payload):
    return payload["issued"] <= payload["now"] <= payload["expires"]
```
返工后：
```python
def solve(payload):
    issued = payload["issued"]
    now = payload["now"]
    expires = payload["expires"]
    return issued < expires and issued <= now < expires
```
修复点：
- 上界改为开区间：`now < expires`（`now == expires` 返回 `False`）。
- 增加空区间守卫：`issued < expires`（`issued == expires` 恒为 `False`）。
- 保留下界闭区间：`issued <= now`。

### 实际测试证据
```
test_before            ... ok
test_empty             ... ok
test_expiry_exclusive  ... ok
test_issued_inclusive  ... ok

Ran 4 tests in 0.000s
OK
EXIT=0
```
4 项全部通过，退出码 `0`。

### 文件保护与范围
- `test_checks.py`：**未修改，内容保持原样**（8 行，492 字节，SHA-256 `c5961419…347ace`）。
- `solution.py`：唯一被修改的文件（165 字节，SHA-256 `e0c958a1…58ddf67`）。
- 项目内无 `AGENTS.md`；未访问网络、外部目录、依赖或项目外文件。