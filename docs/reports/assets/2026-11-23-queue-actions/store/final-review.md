# 队列与旁聊最终登记审查

本次审查完成 vendor 补丁登记，并只读复核线程隔离和回执处理。没有新增确认的问题；此前发现的旁聊默认员工、工作目录被主线程覆盖的问题已修复，相关三项回归包含在 297 项通过的状态测试中。

## 登记结果

`third_party/openmausbot-ui/patch-manifest.json` 本轮登记 14 个既有文件和 3 个新增文件。每个当前 SHA-256 均重新读取实际文件核验；原始 SHA-256 继续对应 `source-manifest.json`，来源清单和本轮范围外的登记条目均未改变。完整机器可读结果见 [vendor-registration.json](vendor-registration.json)。

既有文件是 `shared/wire.ts`、`Composer.tsx`、`ComposerQueuedMessages.tsx` 及其测试、`ChatView.tsx`、`GroupView.tsx`、`use-transcript-viewport.ts` 及其测试、`focus-message.ts`、`stop-turn.ts` 及其测试、`store.tsx` 及其测试，以及首次需要登记修改的 `queue-receipts.ts`。组件位于 `src/components/`，Hook 位于 `src/hooks/`，其余路径由登记文件明确列出。

新增文件是 `src/state/thread-transcripts.ts`、`src/lib/chat-keyboard-scope.ts` 及其测试。前者提取既有 store 的会话投影，后两者限定两个可见聊天区域的键盘归属；未声称这些文件属于原始上游源码。

`DRAVION-PATCHES.md` 新增队列与侧聊说明，记录组件、原执行路径、单一 SSE、会话缓存、全量队列范围以及停止和取消完成回调。最后一次 Composer 回执修正的摘要为 `79ba545e038fdcbcf88da657a7db19876c52ae73f680b9f703afc2d5013bcc07`，已包含在登记中。

## 线程与回执复核

旁聊使用 threadId 定位缓存，再把同一 owner 的目标 transcript 临时投影给现有 reducer；处理完恢复主视图选择与消息。加载请求以 requestId 和 AbortController 隔离，切换、关闭及卸载后的旧响应不能重新打开缓存。加载中到达的线程事件在快照后重放，分页、卡片回答失败、消息撤回及同一 sendId 的 POST/SSE 回执继续进入同一 reducer。

`StoreProvider` 只有一个 `openLiveEvents` 入口。旁聊没有另建 SSE，重连沿用根快照边界并刷新当前旁聊。`SideChat` 通过 `BotEditorStore` 提供所选线程投影，明确绑定群聊操作的 threadId；主聊天和侧聊共享副作用执行器，草稿仍按原会话键存取。

线程专属的群聊默认员工和单聊 cwd 来自旁聊的完整会话响应，主 owner 元数据不能覆盖它们。目标任务的模型选择继续由 `currentTaskBot` 读取，共享模型回退仍来自员工配置。群聊书签响应捕获原 threadId、消息快照与版本，不能切换主线程。

初次快照的 `botQueuedMessagesScope` 和 SSE 的 `scope` 均传入 `replaceBotQueues`。只有 `all` 才同时清理消失的群聊与单聊项；未标注范围时保留上游的群聊队列兼容行为。已消费 queueId 的有界记录继续拦截迟到的入队响应。取消成功后才移除条目；失败保留条目并显示错误。停止成功、失败和重复抑制都执行完成回调，按钮可以结束等待。

## 验证边界

本次登记只修改补丁 JSON、说明和审查证据，没有修改生产或测试源码，也没有启动 GUI、浏览器或构建。此前 4 个状态测试文件的 297 项用例及桌面 TypeScript 检查已通过，原始结果见 [tests.log](tests.log) 和 [typecheck.log](typecheck.log)。这些日志证明 store 与回调层；最终界面构建和交互验收由主执行者记录。
