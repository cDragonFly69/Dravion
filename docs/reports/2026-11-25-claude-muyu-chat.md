# Claude 聊天按 Muyu 样式还原

日期：2026-11-25。范围：U 统一桌面客户端，R29／R77／R82／R96。

## 一句话结论

Claude 聊天的正文、气泡、输入框、工具行、公开思考摘要、表格和代码块已按本机 Muyu 的样式参数实现，并在当前安装的应用中生效。浅深色、窄窗口与历史重载验收已通过。

## 做完了什么

**聊天排版。** 使用 Muyu 2.0.5 的系统字体、15px 正文、23px 行距、736px 内容列和 18px 用户气泡圆角。输入框宽度与内容列一致，普通状态高 96px；黑色矩形背板与聊天画布统一，窄窗口自动排列工具和模型控件。

**消息内容。** 工具组保持单行摘要和可展开详情，失败信息可查看。已有公开思考摘要默认折叠，支持鼠标、键盘和历史重载；表格使用细边框，代码块显示语言、换行与复制控件，并保留现有 Markdown 安全解析、中文加粗和文件预览。

**应用范围。** 以实际 `claude-cli` 执行器识别，不根据模型名猜测；因此该执行器使用 DeepSeek 等模型时也适用。覆盖 Bot、员工私聊和复用 ChatView 的侧聊。Codex 保持原呈现；多员工群聊继续使用群聊布局。

同时修复发送动画结束后遗留定位的根因。原不可见图层会在窗口缩小时占据旧位置；现在位置只存在于动画关键帧中，完成或取消后不再保留宽度。

## 验证边界

没有取得 Muyu 同一条完整会话的逐像素对照。本机 Muyu 当前为未登录 Claude 的空会话，本轮没有登录或发送消息；参考来自实际空窗口观察、安装包静态分析，以及包内 CSS 在合成内容上的测量。若需补齐整窗逐像素证据，需要可复现的同内容 Muyu 会话或参考截图。

本轮证明的是聊天核心参数与交互已实现，而不是整个 Dravion 窗口与 Muyu 完全相同。Dravion 的员工导航、模型菜单、权限控件和文件变更卡仍按已有产品要求保留。

公开思考样例是合成摘要，不代表真实 Claude 会暴露私有思考。原执行器的私有内容过滤保持，界面不编造耗时；工具读取实际运行本机命令，失败工具结果为明确的隔离样例。没有调用在线模型。

## 证据

### 参数与工具

REA 6.8.0 完成 ASAR 静态检查，Craft Anything CLI 0.6.1 完成输入组件静态映射。手动使用现有 ASAR 库读取资源并核对完整性；未复制 Muyu 私有实现、账号数据或素材。版本、摘要和工具限制见[参考分析](assets/2026-11-25-claude-muyu-chat/reference-analysis.json)。

浅深色合计 68 项选定参数一致，涵盖字体、行距、宽度、圆角、内边距和代码栏高度。见[逐项对比](assets/2026-11-25-claude-muyu-chat/metric-comparison.json)和[参考测量](assets/2026-11-25-claude-muyu-chat/muyu-style-measurements.json)。这不是整窗像素差值结果；思考行的行距测量对象是可见文字标签。

### 自动验证

整仓与桌面验证均通过，以下测试存在覆盖重叠，不相加作为独立总数。

| 验证 | 结果 | 证据 |
| --- | --- | --- |
| `npm run verify` | 1,937 项通过，10 项跳过；38.150 秒 | [回执](assets/2026-11-25-claude-muyu-chat/repository-verify.json) |
| 聊天渲染与交互 | 41 文件、674 项通过；5.093 秒 | [回执](assets/2026-11-25-claude-muyu-chat/renderer-tests.json) |
| 发送动画回归 | 6 项通过；1.904 秒 | [回执](assets/2026-11-25-claude-muyu-chat/animation-tests.json) |
| 桌面类型检查 | 通过；5.025 秒 | [回执](assets/2026-11-25-claude-muyu-chat/desktop-typecheck.json) |
| 开发窗口验收 | 通过；13.467 秒 | [回执](assets/2026-11-25-claude-muyu-chat/window-6.json) |

所有上述测试命令设置 60 秒硬超时。窗口验收包含实时工具、错误展开、思考键盘操作、刷新持久化、模型菜单和 Codex 回归；检查 composer 自身的滚动宽度，避免仅检查整页宽度而漏掉内部溢出。

### 构建、截图与安装

本轮候选包为 0.1.0／20261125202158，签名校验通过，4,278 个构建输入在打包前后完全一致，见[构建回执](assets/2026-11-25-claude-muyu-chat/package/build.json)。候选包 Claude、输入控件、Markdown 三组验收分别在 20.200、14.195、13.643 秒通过。

安装时检测到并行任务已安装更新的 20261125202240，安全检查停止了覆盖。该版本与候选包源码指纹和前端 ASAR 完全相同，已经包含本轮修复；保留较新版本，并对其精确原生宿主与前端补跑了 Claude 验收，13.606 秒通过，68 项参数再次一致。见[安装来源说明](assets/2026-11-25-claude-muyu-chat/installation-resolution.json)、[原安装回执副本](assets/2026-11-25-claude-muyu-chat/installation.json)和[当前安装包验收](assets/2026-11-25-claude-muyu-chat/installed-claude.json)。

原安装回执确认 388 条消息、174 项分工及配置、知识和文件摘要保持一致，没有中断运行中的调用。最终交付检查重新核验签名、文件摘要、源码、报告链接，以及所有本轮 fixture 的进程退出和端口关闭，结果见[交付复核](assets/2026-11-25-claude-muyu-chat/delivery-review.json)。

以下是当前安装包的真实 Electron 窗口，内容来自隔离样例；没有在线模型调用。参考 Muyu 的合成测量图另存，不与这些应用截图混淆。

![当前安装包的深色 Claude 会话](assets/2026-11-25-claude-muyu-chat/installed-claude/claude-dark-transcript.png)

![当前安装包的浅色 Claude 会话](assets/2026-11-25-claude-muyu-chat/installed-claude/claude-light-wide.png)

[窄窗口](assets/2026-11-25-claude-muyu-chat/installed-claude/claude-dark-narrow.png)和[工具详情](assets/2026-11-25-claude-muyu-chat/installed-claude/claude-tool-details-light.png)也已核对。

前几轮失败保留为诊断证据：空供应商编号使隔离快照被校验拒绝，修正了样例；窄窗断言发现发送动画残留，修复了实际产品问题。第一次打包输出目录未被忽略，951 个生成文件进入源码指纹；现有源码无变化，改用既有忽略目录重新构建，见[拒绝原因](assets/2026-11-25-claude-muyu-chat/package-output-path-failure/rejection.json)。没有放宽产品校验或忽略失败断言。

## 怎么自己复核

在 macOS 的仓库环境中安装依赖后，以下命令运行桌面专项测试。整仓验证另执行 `npm run verify`；实际窗口验收使用隔离数据与 fixture 执行器。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run test:notices -w @dravion/desktop-client
npm run typecheck -w @dravion/desktop-client
```

已经记录的窗口和参考参数可离线再次比较，不会启动模型或改业务数据。

```sh
python3 docs/reports/assets/2026-11-25-claude-muyu-chat/compare-metrics.py \
  --window docs/reports/assets/2026-11-25-claude-muyu-chat/installed-claude
```

## 参考

本轮复用已有 Markdown、代码高亮、输入框和工具组件，样式集中在执行器范围内，没有增加模型调用或调度权威。

- [阶段完成记录](../milestones/U-universal-desktop.md#claude-muyu-chat-20261125)
- [来源登记](../source-provenance.md)与[上游补丁说明](../../third_party/openmausbot-ui/DRAVION-PATCHES.md)
- [Claude 样式](../../apps/desktop-client/renderer/claude-chat.css)、[公开进度组件](../../apps/desktop-client/renderer/chat-progress.tsx)、[窗口验收](../../apps/desktop-client/scripts/smoke-claude-chat.mjs)

工作保留在 `desktop/scheduler-visuals` 的现有工作区，未创建分支、提交或推送；已有其他任务改动保持。
