# 测试记录

`test-output.txt` 是默认命令的原样输出：

```sh
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer python3 Scripts/test.py
```

这一次在 SwiftPM 构建阶段被 `sandbox-exec: sandbox_apply: Operation not permitted` 拦住，退出码 1，没有进入测试。完整构建日志在 `test-build.log`。

`test-output-opt-in.txt` 是显式开关下的原样输出：

```sh
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer \
DRAVION_SWIFTPM_DISABLE_SANDBOX=1 python3 Scripts/test.py
```

这一次构建成功，测试退出码 0。Swift Testing 汇总为 379 项、35 个套件，2 项 skipped（`aDispatchedRunGoesThroughTheRealServer`、`writesTheWorkbenchFixture`），377 项通过，0 项失败。完整日志在 `test-build-opt-in.log`。

`Scripts/test.py` 的默认行为没有变：只有设置 `DRAVION_SWIFTPM_DISABLE_SANDBOX=1` 时才给 `swift build`／`swift test` 追加 `--disable-sandbox`，不设置时仍按原命令运行。
