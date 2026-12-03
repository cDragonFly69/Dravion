# Bot 回车发送修复

日期：2026-11-07。范围：R63，Bot 输入框。

## 1. 一句话结论

Bot 已支持按 Enter 发送，修复版已安装并打开。Shift+Enter 换行，原来的 Command+Enter 也保留。

## 2. 做完了什么

**补齐遗漏入口。** 上一轮普通回车逻辑放在会话的 @ 选择器内，Bot 没有使用这个组件，因此仍只支持点击按钮或 Command+Enter。本轮提取共享的 `RelayComposerSubmitModifier`，让 Bot 和其他会话使用同一份按键处理。

**保持输入行为一致。** 换行使用原生编辑器；成功提交后同步清空编辑器，长按及连续回车不会重复提交。空内容或未选可用员工时不提交，历史召回继续可用，中文组词保留原生处理。

## 3. 验证边界

发送验证在独立数据目录和原生窗口中进行，连接均为 `/usr/bin/false`，没有调用真实模型。测试窗口的回复失败提示是隔离连接的预期结果；本轮验证的是消息提交、换行与去重。中文组合态通过原生 `NSTextView` 测试覆盖，未把它表述为系统拼音候选窗的实机验收。

## 4. 证据

原生四个测试目标均通过，框架报告 22、56、435、2 项，其中两个既有用例按配置跳过；核心测试用时 30.777 秒。仓库边界、许可、类型检查及 28 个文件的 231 项测试通过。具体结果见 [测试摘要](assets/2026-11-07-bot-enter-send/test-summary.txt) 与 [验证记录](assets/2026-11-07-bot-enter-send/validation.md)。

原生按键确认了 Enter、Shift+Enter、长按与连续回车、Command+Enter、上下键历史召回，以及未选员工时保留草稿。数据库最终恰好有预期的三条测试消息，换行完整、没有重复或空消息，见 [消息核对](assets/2026-11-07-bot-enter-send/message-verification.json)。

下图是隔离测试窗口：上方消息由 Enter 提交，下方两行草稿由 Shift+Enter 输入，尚未提交。

![Bot 发送与两行草稿](assets/2026-11-07-bot-enter-send/bot-shift-enter.png)

最终发布包的 [浅色布局](assets/2026-11-07-bot-enter-send/light-welcome-narrow.png) 与 [深色布局](assets/2026-11-07-bot-enter-send/dark-welcome-narrow.png) 已核对。这两张为离屏渲染，只证明输入框和提示布局；实际按键证据来自上述原生窗口。

已安装版本为 1.1.0（20261107234059），严格签名通过，安装文件与发行包主程序哈希一致。更新前应用空闲、草稿为空；更新后保留原员工选择并返回 Bot，没有代发用户消息。见 [构建清单](assets/2026-11-07-bot-enter-send/build-manifest.json) 与 [安装界面核对](assets/2026-11-07-bot-enter-send/installed-ui-check.json)。

## 5. 怎么自己复核

打开 Bot，选好回答员工后输入内容，按 Enter 应出现一条用户消息并清空输入框。需要两行时用 Shift+Enter；连续回车不应重复刚才的消息。上下键仍可找回与退出上一条输入。

自动验证需要完整 Xcode 和现有仓库依赖。在仓库根执行 `npm run verify`，在 `platforms/desktop` 执行 `python3 Scripts/test.py`。完整命令与隔离数据说明见验证记录。

## 6. 参考

本项对应 [R63 补充需求](../requirements.md)、[D 完成记录](../milestones/D-desktop-client.md)、[P 完成记录](../milestones/P-personal-butler.md) 和 [来源登记](../source-provenance.md)。[本轮代码差异](assets/2026-11-07-bot-enter-send/source-change.patch) 相对于本轮修改前备份生成，可与已有工作区改动区分。

工作保留在 `desktop/scheduler-visuals`，没有提交或推送。隔离测试窗口已关闭，本次没有启动浏览器。
