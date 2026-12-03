# Code 模式右侧会话 UI 重排与模式切换性能优化交付报告

本轮同时解决了 Code 模式下的两项核心体验问题：一是重排右侧停靠会话面板，彻底消除浮动操作图标压住聊天正文以及窄栏下已更改文件列表被路径截断拥挤的问题；二是针对「Tavro 协作 ↔ Code 模式」切换加载缓慢的根因完成前后端四项性能优化，使再次切换模式接近即时响应并缩短冷启动开销。新版 ARM64 签名应用已替换安装至 `/Applications/Tavro.app` 并启动运行。

## 变更要点

界面与性能改造均严格限定在 Code 模式停靠作用域与运行启动路径内，不影响协作模式原有布局及安全所有权校验。

- **消除右侧会话栏浮动图标遮挡正文**：在 `main.css` 与 `CodeConversationPanel.tsx` 中，将 `[data-code-conversations]` 内的 `.pane-title-bar[data-chromeless]` 由绝对定位悬浮层改为独立 `2rem` 顶栏（带画布背景与细底线），同时将正文顶部内边距由 `pt-10` 收紧为 `0.75rem`，并补充左侧细边框分隔线；滚动或顶部首行均不再与操作图标重叠。
- **优化窄栏下「已更改的文件」列表观感**：在 `NativeChatTurnDiffRollup.tsx` 与 `main.css` 中，为汇总卡片增加浅底面层次与 `p-2.5` 留白；在 Code 模式窄栏内隐藏冗余的 `/Users/...` 目录前缀（悬停仍保留完整路径提示），文件名左对齐占满可用宽度并与右侧 `+N -M` 变更数清晰对齐。
- **消除模式往返切换时的 iframe 重排卡顿**：在 `CodeModeHost.tsx` 中，将隐藏态由 `display: none` 改为 `visibility: hidden` 配合 `pointerEvents: none` 与 `inert={!visible}`，避免每次切回协作模式时销毁 VS Code Web / Monaco 布局树与合成层，往返切换无需重新排版。
- **减少首次切入与启动开销**：在 `AppWorkspaceShell.tsx` 中于页面空闲时预加载 `CodeModeHost` 懒加载分块；在 `CodeConversationPanel.tsx` 中过滤未变化的 `conversationDock` 状态写入；在 `code-server-runtime.ts`、`code-server-install-bridge.ts` 与 `code-server-session.ts` 中缓存不可变运行时与内置桥接扩展校验，并将扩展校验、临时目录创建与桥接监听改为 `Promise.all` 并行执行。

## 视觉验收证据

以下浅色与深色截图由生产组件夹具 `native-chat/pane/actions/NativeChatPaneHeader:codeModeDocked`（360px 窄栏）实时渲染并归档，顶部操作条与首行正文完全分离，文件列表文件名左对齐无路径挤压。

![Code 模式右侧会话面板浅色](./assets/2026-12-03-code-mode-chat-ui-and-perf/native-chat__pane__actions__NativeChatPaneHeader--codeModeDocked.light.png)

![Code 模式右侧会话面板深色](./assets/2026-12-03-code-mode-chat-ui-and-perf/native-chat__pane__actions__NativeChatPaneHeader--codeModeDocked.dark.png)

## 验证与安装记录

本轮 9 个改动文件通过格式、静态检查、全量前端类型检查、7 项单元测试与明暗双主题截图核验，并已完成 ARM64 签名构建与正式替换安装。

- **静态检查与单测**：9 个改动文件 `oxfmt`、`oxlint` 均 0 警告 0 错误，全量 `pnpm tc:web` 0 错误；`code-server-runtime.test.ts`（3/3）、`code-project-session.test.ts`（3/3）与 `code-conversation-ownership.test.ts`（1/1）共 7/7 通过。
- **构建与安装**：完成 ARM64 打包签名与 `codesign --verify --deep --strict` 深度校验，原子替换至 `/Applications/Tavro.app`（版本 `1.4.214-local.1796279145953.c276d0b22a8a`，ASAR SHA-256 `d3cb5d2ea4bb7ddd6d35094f98e07cbb366153e5c40ef433df22a985336a6bb4`，前台运行 PID `64126`），临时 `dist/`、`out/` 与旧备份已清理，详见 [installation.json](./assets/2026-12-03-code-mode-chat-ui-and-perf/installation.json)。
