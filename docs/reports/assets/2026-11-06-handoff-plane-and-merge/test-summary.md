# 测试结果摘要

`Scripts/test.py` 按要求执行了，退出码 1，但失败发生在构建阶段，不是测试断言：`swift build --build-tests` 加载清单时被当前执行沙箱拒绝，原始输出在 `test-output.txt`，详细构建日志在 `test-build.log`，两者合并的版本在 `test-output-combined.txt`。因此这个命令实际运行的测试数是 0，通过 0，失败 0，跳过 0，不能写成测试全部通过。

作为补充，我手动运行了 `swift test --disable-sandbox`，退出码 0。Swift Testing 汇总为 362 个用例、32 个套件；日志里有 2 个 skipped，分别是 `aDispatchedRunGoesThroughTheRealServer` 和 `writesTheWorkbenchFixture`，其余 360 个通过，0 个失败。完整输出在 `test-output-bypass.txt`。

这个补充运行不是 `Scripts/test.py` 的结果，`Scripts/test.py` 仍然因为 SwiftPM 沙箱失败。把两项分开记录，避免把未执行的测试说成通过。
