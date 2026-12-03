# 顶部会话按 Bot 显示

日期：2026-11-26。范围：R18／R28／R66／R96，同日顶部会话标签修订。

## 1. 当前结论

顶部会话已按当前选中 Bot 隔离，并已在正式客户端生效。选择 Claude 时显示该 Claude Bot 的会话，选择 Codex 时显示该 Codex Bot 的会话；各自保存的标签和草稿仍然保留。

## 2. 改动与原因

原标签已经保存 owner kind、owner ID、thread ID，但渲染时把所有已打开标签一起解析显示，因此切换 Bot 后仍混有其他 Bot 的会话。现在从同一份保存记录中筛出当前所属身份，让显示、关闭邻项、键盘切换与最后一个标签保护使用同一组条目。

每个具体 Bot 独立，使用同一客户端的两位员工也不会合并。切回 Bot 时恢复原本选中的会话，群聊按群身份隔离；新建仍属于当前 Bot，原头像胶囊和历史入口保留。模型、权限、执行、后台任务与草稿继续走原逻辑，没有复制消息或另建会话状态。

旧版已保存的混合标签无需清空或迁移。其他 Bot 的标签只是暂时不显示，切回仍在；关闭当前标签只选择同 Bot 的相邻会话，最后一个标签不能关闭。

## 3. 验证

修复前新增的三项场景均复现混合标签问题，见[失败记录](assets/2026-11-26-bot-scoped-tabs/unit-before/result.json)与[断言日志](assets/2026-11-26-bot-scoped-tabs/unit-before/test.log)。修复后，会话标签、历史列表与会话恢复 29 项通过，耗时 0.822 秒，见[专项记录](assets/2026-11-26-bot-scoped-tabs/unit/result.json)。

全量聊天界面 47 文件、780 项通过，耗时 4.859 秒，见[完整回归](assets/2026-11-26-bot-scoped-tabs/ui-regression-complete/result.json)。类型检查 4.865 秒、构建 20.181 秒通过，见[最终构建](assets/2026-11-26-bot-scoped-tabs/build-final/verification.json)。

实际 Electron 窗口确认 Claude 和 Codex 各自只显示自己的两个会话，来回恢复选中项与草稿，模型配置保持不变。私人 Bot 与群聊也按身份隔离；运行时新建、独立回复归属、关闭、历史重新打开、重载、连续键盘、浅深色及 1280／980／760px 宽度检查通过。见[窗口结果](assets/2026-11-26-bot-scoped-tabs/window-final/result.json)、[布局测量](assets/2026-11-26-bot-scoped-tabs/window-final/conversation-tabs-geometry.json)与[清理记录](assets/2026-11-26-bot-scoped-tabs/window-final/fixture-cleanup.json)。全部使用隔离数据与合成执行器。

下面两张图来自正式安装版的同一个隔离工作区。切换 Bot 后顶部只保留所属会话，头像胶囊仍在。

![Claude 的子会话](assets/2026-11-26-bot-scoped-tabs/installed-final/owner-claude.png)

![Codex 的子会话](assets/2026-11-26-bot-scoped-tabs/installed-final/owner-engineer.png)

首次全量回归发现群聊新增接口后，原消息反馈测试的扩展 mock 未声明成员和详情入口；补齐隔离 mock 后通过，不改产品逻辑。首次类型检查撞上共享工作区代理代码变更中的未定义引用，随后原文件已更新，复验通过。首次窗口沿用了“重载后全局标签数量相同”的旧断言，实际启动仍按原逻辑进入私人助手；调整为选择对应 Bot 后验证标签恢复，通过后保留了原启动行为。失败证据分别保存在 `ui-regression`、`ui-regression-final`、`build` 和 `window`。

整库前两次分别在 Codex 合成子进程启动等待、OpenCode 合成进程取消后的即时存活检查失败，涉及的测试未由本轮修改，原记录为[首次](assets/2026-11-26-bot-scoped-tabs/repository/verification.json)和[复验](assets/2026-11-26-bot-scoped-tabs/repository-recheck/verification.json)。随后使用已有分组入口以 4 个 worker 复验，边界、许可、架构、清理、类型检查与全部测试通过：第一组 1,091 项通过、1 项跳过，第二组 915 项通过，共 2,006 项通过。见[完整回执](assets/2026-11-26-bot-scoped-tabs/repository-bounded/verification.json)。每组仍保留 60 秒硬超时，没有放宽断言或新增跳过用例。

并行网络代码稳定后，再次[桌面类型检查](assets/2026-11-26-bot-scoped-tabs/typecheck-package/result.json)通过（3.587 秒）；[整库分组复验](assets/2026-11-26-bot-scoped-tabs/repository-final/verification.json)同样为 2,006 项通过、1 项跳过，两组分别耗时 21.889 秒与 44.643 秒。

### 正式安装版

正式版本为 `20261126102433`，复用共享工作区已经安装的签名包。本轮修改和测试文件的摘要与包内构建输入一致，4,341 个输入在构建前后保持不变。该版本的[构建回执](assets/2026-11-26-summary-panel-launcher/package/build.json)、[完整 UI 回归](assets/2026-11-26-summary-panel-launcher/chat-tests.json)和[整库回执](assets/2026-11-26-summary-panel-launcher/verify.json)均保留，没有重复覆盖正式应用。

最终[安装版会话专项](assets/2026-11-26-bot-scoped-tabs/installed-final/result.json)覆盖 Bot 隔离、独立草稿、模型配置、关闭与历史恢复、群聊、键盘、浅深色和三种窗口宽度。测试使用合成执行器及隔离数据；[包身份核对](assets/2026-11-26-bot-scoped-tabs/installed-final/bundle-verification.json)确认测试前后应用内容一致，[清理记录](assets/2026-11-26-bot-scoped-tabs/installed-final/fixture-cleanup.json)确认测试进程、端口和临时目录已回收。

共享[安装回执](assets/2026-11-26-summary-panel-launcher/installation.json)为 passed／verified，消息、分工、配置、知识、附件和数据库检查保持一致，旧应用备份保留。当前源码、安装身份、严格签名、报告链接与本轮调试资源见[交付复核](assets/2026-11-26-bot-scoped-tabs/delivery-review.json)。

本轮单独打包的两次失败都保留原记录：[首次](assets/2026-11-26-bot-scoped-tabs/package/rejected.json)因构建期间四个网络文件变化被拒；[第二次](assets/2026-11-26-bot-scoped-tabs/package-final/rejected.json)因并行构建改变原生宿主记录而中止，两次都没有安装。首轮候选副本已按[清理回执](assets/2026-11-26-bot-scoped-tabs/rejected-candidate-cleanup.json)移除。首次正式包验收恰逢另一任务更新应用，因此另做上述最终版本验收，保留早期 `installed` 记录但不将其作为最终包身份依据。

## 4. 自行复核

进入一个 Bot，打开或新建两条会话，再选择另一个 Bot。顶部应只剩后者的会话；切回来应恢复原标签和选中会话。给两个子会话各写一份未发送草稿，来回切换应各自恢复；关闭一个 Bot 的当前标签不会跳到另一个 Bot。

本机开发环境已有 Node 依赖。可以运行以下专项检查，测试进程应设置 60 秒硬上限；图形验收脚本使用隔离工作区和合成执行器，不发起真实模型请求。

```sh
node node_modules/vitest/vitest.mjs run --config apps/desktop-client/renderer/chat-notices.vitest.config.ts apps/desktop-client/renderer/conversation-tabs.test.tsx apps/desktop-client/renderer/employee-conversations.test.tsx apps/desktop-client/renderer/employee-conversation-restore.test.tsx
```

## 5. 参考

需求见 [requirements](../requirements.md#bot-scoped-tabs-20261126)。实现为 `apps/desktop-client/renderer/conversation-tabs.tsx`，复用原 `conversation-tabs-state.ts`、`PanelTabs` 与 OpenMausBot 线程导航。实际窗口验收沿用 `apps/desktop-client/scripts/smoke-conversation-tabs.mjs`，阶段记录见 [U](../milestones/U-universal-desktop.md#bot-scoped-tabs-20261126)。
