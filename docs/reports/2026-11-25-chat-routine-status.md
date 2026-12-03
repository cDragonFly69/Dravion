# 去掉聊天中的模型诊断与分析占位提示

日期：2026-11-25。范围：R29／R78／R82／R96，统一桌面聊天的执行消息呈现。

## 一句话结论

截图中的模型识别诊断和“正在分析请求…”已从聊天显示中移除，当前安装版已经包含修复。新回复和重新打开的历史会话共用同一规则，正常正文、工具过程、重连和真实失败仍然显示。

## 做完了什么

第一行是 Claude 执行器 SDK 的模型识别诊断，第二行是收到思考事件时生成的通用占位提示。它们原先与其他状态一起被投影成聊天行，因此回复结束后仍留在记录中。

现在由共享的消息投影规则完整匹配这两种已知状态，直接不生成对应聊天行，也不会留下空行。原始事件仍保存在执行记录中，无需修改历史数据。模型自己输出的正文、公开说明、思考摘要及错误类型事件不经过这项过滤。

模型诊断必须是完整 JSON，且只含模型名称和 `query_source: sdk`。附带错误字段、多行失败信息、损坏 JSON 或其他未知状态继续显示，避免把变化后的诊断静默丢弃。

## 证据

针对性测试有 2 个文件、177 项通过，覆盖实时投影、历史重载、原始数据保持、错误及正常正文不被过滤。界面测试有 41 个文件、672 项通过；桌面类型检查、原生宿主与前端／宿主构建通过。

整仓 `npm run verify` 在 34.119 秒通过：146 个文件通过、3 个跳过，1,928 项测试通过、10 项跳过。验证命令、计数和早期失败原因保存在[验证摘要](assets/2026-11-25-chat-routine-status/validation-summary.json)。测试进程组设有 60 秒硬上限。

隔离 Electron 验证覆盖私聊运行中、历史重载、群聊重载、工具详情、最终失败、浅深色及 850px 窄窗口。兼容模式和当前工作区模式均确认原始两条状态仍存在，而聊天 DOM 和公开消息投影中不存在这两行；没有调用在线模型。见[候选兼容模式](assets/2026-11-25-chat-routine-status/packaged-legacy-final/result.json)与[候选工作区模式](assets/2026-11-25-chat-routine-status/packaged-workspace-final/result.json)。

最终又直接使用当前正式安装版的可执行文件，启动隔离工作区复测，结果[全部通过](assets/2026-11-25-chat-routine-status/installed-workspace/result.json)。[原始状态与界面检查](assets/2026-11-25-chat-routine-status/installed-workspace/execution-checks.json)记录三类场景的过滤结果。以下截图来自这次隔离运行，使用样例内容，不是用户的真实聊天。

![已安装版的深色聊天](assets/2026-11-25-chat-routine-status/installed-workspace/execution-complete-dark.png)

![已安装版的浅色聊天](assets/2026-11-25-chat-routine-status/installed-workspace/execution-complete-light.png)

旧验收脚本仍使用此前的行高和颜色，本轮按现有黑白主题更新断言，并从实际背景计算对比度。产品外观未因修正验收而改变。整仓首次检查还发现已有源码清单计数过期，使用原生成器更新了清单。

本机保留较新的 `0.1.0 / 20261125191416`。并行 Markdown 任务已安装它，其中包含本轮修复；其全部 4,264 个构建输入前后一致，聊天归档 SHA-256 与本轮候选完全相同。本轮安装器检测到版本变化后在暂存前退出，没有用较旧候选覆盖新版，见[核对记录](assets/2026-11-25-chat-routine-status/installation-resolution.json)。

两次候选打包期间变化的只有另一项任务的未打包测试脚本，原始差异与[范围复核](assets/2026-11-25-chat-routine-status/package-final/input-scope-review.json)均保留。本轮随后只修正验收脚本的初始主题选择，应用代码未再改动；[构建后测试差异](assets/2026-11-25-chat-routine-status/post-build-verification-update.json)单独记录。

正式安装的[原安装回执](assets/2026-11-25-message-markdown/installation.json)确认 388 条消息、174 项分工及配置、知识与附件摘要保持一致。本轮也重新核对安装版的签名、进程和数据，并清理本次测试窗口、端口和临时数据；见[交付复核](assets/2026-11-25-chat-routine-status/delivery-review.json)与[清理记录](assets/2026-11-25-chat-routine-status/cleanup-verification.json)。长日志留在 `/tmp/dravion-chat-status`，随临时目录清理。

## 怎么自己复核

打开原先出现这两行的会话，切换到其他会话后再返回。模型回复应直接显示，不再出现截图中的模型诊断和分析占位。正常执行中的忙碌反馈、重连提示和实际失败仍可见。

开发验证需要已经安装本仓库 npm workspace 依赖与 Node.js 22.12 以上。针对性检查可执行：

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
node ../../node_modules/vitest/vitest.mjs run --config vitest.config.ts test/execution-notices.test.ts test/projection.test.ts
npm run typecheck
```

## 参考

实现见 [execution-notices.ts](../../apps/desktop-client/shared/execution-notices.ts)，本轮代码和验收差异见 [fix.diff](assets/2026-11-25-chat-routine-status/fix.diff)。原始模型事件采集与存储规则保持，未引入外部源码。

完成记录见 [U 阶段文档](../milestones/U-universal-desktop.md#chat-routine-status-20261125)。改动保留在当前 `desktop/scheduler-visuals` 分支，未提交或推送，其他已有修改保留。
