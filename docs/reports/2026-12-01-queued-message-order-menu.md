# OT 排队消息顺序调整报告

日期：2026-12-01  
范围：R97 桌面聊天排队消息

## 1. 一句话结论

现在可以在待发送消息的“···”菜单里逐条前移或后移，改动仍交给原执行主机保存，并继续由原队列自动发送。队列回归测试、Web 类型检查和桌面 Vite 构建通过；完整增量门禁仍被仓库现有的更新器类型错误、迁移 ratchet 和本地化基线问题阻挡。

## 2. 做完了什么

**逐条调整顺序。** 每条未发送消息都可移动一位；队首的“前移”和队尾的“后移”禁用，发送中的消息不显示菜单。入口和边界状态位于 `src/renderer/src/components/native-chat/queue/NativeChatQueuedMessageCard.tsx` 与 `src/renderer/src/components/native-chat/queue/NativeChatQueuedMessageReorderMenu.tsx`。

**沿用主机队列顺序。** 前后邻居从完整待发送队列计算，因此折叠隐藏的行也计入位置。菜单复用既有 `controller.reorder.move` 和 `agentSession.queuedMessageMove`，没有增加 renderer 私有顺序或发送路径；队列主机仍依据保存的位置继续发送。排序状态在 `src/renderer/src/components/native-chat/queue/NativeChatQueuedMessageRows.tsx` 中准备，既有主机 RPC 与队列 journal 负责保存。

**补齐语言与边界截图。** 菜单文案加入英文、简体中文和繁体中文；组件夹具覆盖队首与中间行的浅色、深色状态。资源位于 `src/renderer/src/components/native-chat/queue/NativeChatQueuedMessageReorderMenu.fixture.tsx` 和三份 locale 目录。

## 3. 没做完什么

**没有在真实账号会话里触发模型发送。** 本轮以离屏组件夹具和既有主机队列接口验证交互，没有向真实聊天发送测试消息；若要确认实际模型回复顺序，需要在可丢弃的测试聊天里排入几条消息、调整顺序后观察队列发送。

**完整增量门禁未全部通过。** 10 个本次变更路径触发 41 项检查，其中 16 项因现有更新器类型不匹配、迁移相关 ratchet、本地化目录漂移及其他组件的 React Compiler 诊断失败；失败没有指向排序菜单。使用功能不需要额外操作，这些仓库级问题需要在各自维护任务中处理。

## 4. 证据

### 测试

排队消息列表回归测试 1 个文件、15 项全部通过，用时约 3 秒。该测试覆盖既有队列列表行为；新菜单边界另由下方离屏截图证明，不把它当成真实主机发送测试。

Web 类型检查通过。完整增量门禁的失败输出保存在[门禁记录](assets/2026-12-01-queued-message-order-menu/scoped-check-output.txt)，逐项结果汇总见[验证摘要](assets/2026-12-01-queued-message-order-menu/verification.json)。

### 构建

Electron Vite 桌面构建成功：转换 14,677 个模块，生成 444 个 renderer chunk，Vite 用时 13.71 秒。预加载验证与 renderer boot graph 检查通过；这是开发构建，没有签名、打包或安装桌面应用。完整输出见[构建日志](assets/2026-12-01-queued-message-order-menu/desktop-build-output.txt)。

### 截图

这些截图来自组件夹具中的真实 DropdownMenu 渲染，能证明菜单可见及边界禁用状态；它们不证明真实主机已发送消息。

![浅色队首：前移禁用](assets/2026-12-01-queued-message-order-menu/native-chat__queue__NativeChatQueuedMessageReorderMenu--first.light.png)

![深色队首：前移禁用](assets/2026-12-01-queued-message-order-menu/native-chat__queue__NativeChatQueuedMessageReorderMenu--first.dark.png)

![浅色中间消息：两个方向可用](assets/2026-12-01-queued-message-order-menu/native-chat__queue__NativeChatQueuedMessageReorderMenu--middle.light.png)

![深色中间消息：两个方向可用](assets/2026-12-01-queued-message-order-menu/native-chat__queue__NativeChatQueuedMessageReorderMenu--middle.dark.png)

## 6. 怎么自己复核

先将 Node 切到 24.22.3，并安装项目要求的 pnpm 12.18.0 与依赖，然后在仓库根目录运行：

```sh
node config/scripts/test-runtime/execution-policy/run-vitest.mjs src/renderer/src/components/native-chat/queue/NativeChatQueuedMessageList.test.tsx --config config/vitest.config.ts --passWithNoTests --maxWorkers=2
node config/scripts/typecheck/project-execution/run-typecheck-projects-in-parallel.mjs --project=config/tsconfig.tc.web.json
node config/scripts/desktop-build/execution/run-electron-vite-build.mjs
pnpm check:changed
```

本轮执行环境没有可用的 pnpm 12.18.0 启动器，因此直接用 Node 24 调用了同一 `check-changed.mjs` 门禁脚本；当前 Git 索引 SHA-1 保持 `bc7331c6c6eb6d50cd499ae78697a971aad1345b`。

## 7. 参考

- 阶段需求与验证记录：[OT 桌面阶段](../milestones/OT-desktop.md#queued-message-order-menu-20261201)
- 需求编号：[R97 排队消息顺序菜单](../requirements.md#r97-queued-message-order-menu-20261201)
- 主机排序入口：`src/main/runtime/rpc/methods/structured-sessions/conversation/structured-agent-session-queued-methods.ts`
- 主机队列位置计算：`src/main/native-chat/agent-session-journal/queued-messages/queued-message-move.ts`
- React Compiler 收紧的基线：`config/react-compiler-bailout-baseline.txt`
- 外部源码：本项未导入第三方实现；沿用 `docs/source-provenance.md` 已登记的原生队列和 UI 组件。
