# Bot 回车发送验证记录

本轮针对用户截图中的 Bot 输入框。修改文件为 `platforms/desktop/Sources/Relay/RelayAssistantView.swift` 和 `platforms/desktop/Sources/Relay/RelayMentionPicker.swift`，既有会话的 Return 处理抽出共享，不新增输入解析分支或外部依赖。

## 自动测试

`python3 Scripts/test.py` 退出 0，四个测试目标分别报告 22、56、435、2 项，耗时分别为 0.012、0.285、30.777、0.145 秒。`aDispatchedRunGoesThroughTheRealServer` 与 `writesTheWorkbenchFixture` 两个既有用例按配置跳过，测试执行保留 60 秒进程组硬超时。

`RelayInputHistoryKeysTests.returnSendsAndShiftReturnInsertsNewline` 覆盖普通 Return、Shift+Return、其他修饰键、原生选区替换换行与发送后字段同步。`boundaryArrowsKeepMultilineNavigationSelectionAndComposition` 覆盖上下键边界、选区和 marked text 期间保留原生输入。本轮没有新增与实现重复的测试，以实际 Bot 窗口补齐此前缺失的入口验证。

`npm run verify` 退出 0：边界、许可、TypeScript 类型检查和 28 个测试文件的 231 项测试通过，测试用时 15.26 秒。关键输出保存为 [test-summary.txt](test-summary.txt)。完整原生日志位于 `platforms/desktop/.build/native-tests.log`，驱动、仓库和构建日志位于 `/tmp/dravion-bot-enter-20261107/`，会随构建或临时目录清理。

## 原生窗口和持久化

通过 `RelaySmoke ui-fixture` 建立独立数据目录，所有连接的可执行文件为 `/usr/bin/false`。使用最终发布包的程序建立独立 QA 应用，仅修改应用身份、隔离数据启动参数和签名。重新签名会改变完整可执行文件哈希；Mach-O 的 38 个有文件内容的节逐一哈希一致，包括 `__TEXT,__text`，见 [qa-manifest.json](qa-manifest.json)。

实际通过原生界面工具操作 Bot 输入框，使用粘贴填充测试文本、原生按键验证提交。最终 [消息查询结果](message-verification.json) 与 [原生界面状态](native-ui.txt) 可相互核对。

| 操作 | 结果 |
| --- | --- |
| 未选择回答员工，输入文本后 Enter | 草稿保持，按钮不可用，无消息 |
| 选 Codex 工程师，普通 Enter | 恰好一条用户消息，输入清空 |
| 空输入连续 Enter、长按 Enter | 消息数量仍为一条 |
| Shift+Enter 后输入第二行 | 原生字段有真实换行，消息数量仍为一条 |
| 两行草稿长按 Return 1 秒，再连续 Return 两次 | 恰好新增一条含换行的消息，输入清空 |
| Command+Enter | 恰好新增第三条用户消息，输入清空 |
| Up、Down | 召回第三条输入，再恢复空草稿，不提交消息 |

测试连接的回复失败卡是预期现象，错误为“无法读取 Codex MCP 配置，已停止以保持角色工具范围”。测试没有调用真实模型，也不宣称模型回复成功。中文文本通过粘贴输入；真实系统拼音候选窗没有在本轮操作，组合态证据来自上述原生编辑器自动测试。

## 外观、构建与安装

`python3 Scripts/bundle.py` 退出 0，产物为 1.1.0（20261107234059）。最终 Release 渲染浅深色的 1240×820 和 1020×700 输入页面，窄窗口的按键提示完整可见；离屏图不用于证明键盘行为。

安装前通过原生界面确认调度器空闲，Bot 草稿已为空、仍选 DeepSeek 工程师；正常退出应用后保留旧包，再安装新包并重开 Bot。主程序 SHA-256 为 `1b33a9c3e815c47b994157fcec176cf31d4f14a6eca17b1deecf89462d84f8bf`，发行包与 `/Applications/Dravion.app` 相同，`codesign --verify --deep --strict` 退出 0。

旧包保存在 `platforms/desktop/release/previous/Dravion-before-bot-enter-20261107234059.app`。安装后控件出现“Enter 发送 · Shift+Enter 换行”，员工选择与空草稿保持；只保存核对结论，没有把用户聊天或配置复制到报告。QA 窗口正常退出，进程检查确认已关闭。

## 复现命令

以下命令需要本机完整 Xcode、现有仓库依赖和签名身份。隔离渲染不会发送模型请求；按键测试需打开隔离应用并按上表操作。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
cd platforms/desktop
python3 Scripts/test.py
python3 Scripts/bundle.py
.build/debug/RelaySmoke ui-fixture /tmp/dravion-bot-enter-recheck .sidecars _
RELAY_DATA_DIR=/tmp/dravion-bot-enter-recheck/data \
RELAY_RENDER_DIR=/tmp/dravion-bot-enter-recheck/render \
RELAY_RENDER_ASSISTANT=1 RELAY_RENDER_ASSISTANT_EMPTY_ONLY=1 \
release/Dravion.app/Contents/MacOS/Relay --ui-test --render-fixture
codesign --verify --deep --strict /Applications/Dravion.app
```

复核代码差异未引入静默失败、重复的发送判断或新的持久化来源，`git diff --check` 通过。本轮未提交和推送，其他未提交工作保留。
