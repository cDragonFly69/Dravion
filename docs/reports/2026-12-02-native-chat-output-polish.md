# Native Chat 输出界面优化报告

日期：2026-12-02
范围：桌面端代码模式输出流（`native-chat`）的视觉层级、工具调用行、活动文案、分隔线与默认栏宽
结论：已完成代码改造、静态检查、单元测试、深浅双色离屏渲染验证，以及新版 macOS 应用构建、安装、启动与旧构建产物清理。

## 1. 一句话结论

输出界面已经按「紧凑终端日志 + 清晰时间线对话流」并提升暗色可读性的方案正式落地，新版桌面应用已安装到系统应用目录并成功打开，旧的本地构建产物和旧版应用均已清理。进行中的工作步骤会沿左侧细竖线聚拢并保持清晰可读，最终回答顶格高亮显示，工具调用行改为双行紧凑卡片并补齐折叠箭头，中文界面下的活动状态也不再夹杂英文硬编码提示。本次改动已通过静态规则检查、组件双主题渲染和安装包内容与签名校验，可以直接在已打开的桌面应用中体验。

## 2. 做完了什么

这次改动围绕四个用户直接能感受到的阅读痛点展开，全部复用项目既有的聊天设计变量，自动适配深色和浅色主题。

**过程轨迹与最终回复分层，并提升暗色可读性。** 助手在工作过程中发出的阶段性播报通过左侧竖向引导线收拢成连续轨迹，正文保持清晰的 `text-chat-foreground` 亮度，最终答复则回到主列顶格并采用更高对比度的 `text-chat-foreground-strong`；同时把暗色主题的 `--chat-faint-mix` 从 83% 提升至 94%，让工具路径、活动提示和元信息都不再发灰偏暗。改动在 `src/renderer/src/components/native-chat/messages/rows/NativeChatAssistantMessageRow.tsx`、`src/renderer/src/components/native-chat/tools/runs/NativeChatToolRun.tsx`、`src/renderer/src/components/native-chat/messages/reasoning/NativeChatTurnActivityLine.tsx` 和 `src/renderer/src/assets/main.css`。

**工具调用行改为紧凑双行卡片。** 可展开的工具汇总不再与原始命令路径挤在同一行截断，而是收进带细边框的浅底条，前置折叠箭头以提示可展开，右侧保留完成勾选或运行脉冲点；正在执行工具时，具体命令和路径单独占第二行并以等宽字体完整显示。改动在 `src/renderer/src/components/native-chat/tools/runs/NativeChatToolRun.tsx`。

**轮次状态栏与新消息标记去噪。** 顶部的计时状态栏去掉了容易与正文打架的通栏底边，改为前置折叠箭头或运行圆点、居中对齐左侧时间线轴，并用行内细线收尾；「新消息」标记改为居中圆角胶囊加弱化细线，不再把进行中的一轮输出生硬截断。改动在 `src/renderer/src/components/native-chat/conversation/turns/NativeChatWorkingStatus.tsx` 和 `src/renderer/src/components/native-chat/viewport/new-rows/NativeChatNewRowsMarker.tsx`。

**中英文活动状态统一与默认栏宽加宽。** 渲染层把 Codex 与 Claude 的常见活动短语（例如 `Thinking through the request`）接入多语言词典，在中文界面显示为「正在分析请求」等自然中文，同时保留模型动态推理标题原样透传；默认「舒适」栏宽从 46rem 调整到 54rem，「宽」档位从 60rem 调整到 68rem，给长路径和代码块留出更舒展的空间。改动在 `src/renderer/src/components/native-chat/messages/reasoning/NativeChatTurnActivityLine.tsx`、`src/renderer/src/i18n/locales/en.json`、`src/renderer/src/i18n/locales/zh.json`、`src/renderer/src/components/native-chat/appearance/native-chat-appearance-style.ts`、`src/shared/native-chat/settings/native-chat-appearance-settings.ts` 和 `src/renderer/src/assets/main.css`。

## 3. 没做完什么

仓库内存在 3 处与本次改动无关的既有基线报错，本次保持未动以避免扩大改动面：`src/renderer/src/components/sidebar/` 下 4 条 TypeScript 报错、`modelRoute.sourceError` 词典重复回退报错，以及 `WorkerDockGlyph.test.tsx` 中 `.worker-dock-dot-grid[data-animation-offscreen]` 选择器断言失败。如需处理可在独立任务中单独修复。

## 4. 证据

### 构建与安装验证

新版应用已安装至 `/Applications/Tavro.app`，版本号为 `1.4.214-local.1796215752510.c276d0b22a8a`，同时修正了 `config/electron-builder.config.cjs` 中 CLI 运行时缺失的 `asarUnpack` 路径配置。通过校验确认新安装的应用内已包含本次样式、中文词典与组件改动，代码签名校验通过，并已拉起运行（PID 88570）；工作区内临时生成的 `dist/` 与 `out/` 构建产物已全部删除。

```sh
codesign --verify --deep --strict /Applications/Tavro.app
rg -l "data-native-chat-process-step|正在分析请求|--chat-faint-mix:94%|54rem" /Applications/Tavro.app/Contents/Resources/app.asar.unpacked/out/renderer/
rm -rf dist out
open -a /Applications/Tavro.app
```

### 静态检查与单元测试

本次修改和新增的 8 个 TypeScript/TSX 文件全部通过格式检查、172 条 `oxlint` 规则、设计系统规则、无用样式规则和 `ast-grep` 聊天排版约束，返回 0 警告 0 错误；渲染层类型检查中上述文件 0 报错。`en.json` 与 `zh.json` 均通过 JSON 解析校验。

运行 `src/renderer/src/components/native-chat/` 与 `src/shared/native-chat/` 下的 64 个测试文件共 293 项单元测试，耗时 25.63 秒，通过 292 项，仅 1 项既有的 `WorkerDockGlyph.test.tsx` 失败。

```sh
./node_modules/.bin/oxlint src/renderer/src/components/native-chat/messages/rows/NativeChatAssistantMessageRow.tsx src/renderer/src/components/native-chat/tools/runs/NativeChatToolRun.tsx src/renderer/src/components/native-chat/conversation/turns/NativeChatWorkingStatus.tsx src/renderer/src/components/native-chat/messages/reasoning/NativeChatTurnActivityLine.tsx src/renderer/src/components/native-chat/viewport/new-rows/NativeChatNewRowsMarker.tsx src/renderer/src/components/native-chat/appearance/native-chat-appearance-style.ts src/shared/native-chat/settings/native-chat-appearance-settings.ts src/renderer/src/components/native-chat/messages/rows/NativeChatProcessTimeline.fixture.tsx
./node_modules/.bin/ast-grep scan --config config/sgconfig.yml --min-severity warning src/renderer/src/components/native-chat/messages/rows/NativeChatAssistantMessageRow.tsx src/renderer/src/components/native-chat/tools/runs/NativeChatToolRun.tsx src/renderer/src/components/native-chat/conversation/turns/NativeChatWorkingStatus.tsx src/renderer/src/components/native-chat/messages/reasoning/NativeChatTurnActivityLine.tsx src/renderer/src/components/native-chat/viewport/new-rows/NativeChatNewRowsMarker.tsx src/renderer/src/components/native-chat/appearance/native-chat-appearance-style.ts src/renderer/src/components/native-chat/messages/rows/NativeChatProcessTimeline.fixture.tsx
node config/scripts/test-runtime/execution-policy/run-vitest.mjs run --config config/vitest.config.ts --maxWorkers=2 src/renderer/src/components/native-chat/ src/shared/native-chat/
```

### 截图

以下 4 张 2x 截图来自新增的组件 Fixture `src/renderer/src/components/native-chat/messages/rows/NativeChatProcessTimeline.fixture.tsx`，由项目自带的无头 Chromium 渲染器生成，控制台 0 报错。离屏组件渲染可以证明真实 DOM 排版、主题变量对比度、对齐轴线和中文字段渲染正常，但不证明 Electron 主进程与真实流式事件推送的时序表现。

进行中轮次在深色主题下的效果如下，可以看到顶部运行圆点与左侧时间线轴对齐、双行工具卡片完整显示长路径，以及底部统一翻译为中文的「正在分析请求」。

![进行中轮次深色主题效果](assets/2026-12-02-native-chat-output-polish/native-chat__messages__rows__NativeChatProcessTimeline--workingTurnZh.dark.png)

同一进行中轮次在浅色主题下的效果如下，细边框与浅底卡片在浅色画布上同样清晰克制。

![进行中轮次浅色主题效果](assets/2026-12-02-native-chat-output-polish/native-chat__messages__rows__NativeChatProcessTimeline--workingTurnZh.light.png)

轮次结束后展开查看过程的效果如下，过程播报与工具条沿竖线收拢，最终结论顶格高亮显示。

![已结束展开轮次深色主题效果](assets/2026-12-02-native-chat-output-polish/native-chat__messages__rows__NativeChatProcessTimeline--settledExpandedTurnZh.dark.png)

同一已结束展开轮次在浅色主题下的效果如下，方便核对双主题一致性。

![已结束展开轮次浅色主题效果](assets/2026-12-02-native-chat-output-polish/native-chat__messages__rows__NativeChatProcessTimeline--settledExpandedTurnZh.light.png)

## 6. 怎么自己复核

在仓库根目录执行下面命令即可重新生成深浅双色截图，或启动本地 Fixture 浏览器交互式点击展开工具条查看效果。

```sh
node config/scripts/component-fixtures/fixtures-shot.mjs native-chat/messages/rows/NativeChatProcessTimeline --theme both --scale 2
pnpm dev:fixtures
```

## 7. 参考

- 设计与排版规范：`docs/STYLEGUIDE.md`、`docs/styleguide/native-chat.md`
- 呈现规范：`docs/reporting.md`
- 新增可视化回归 Fixture：`src/renderer/src/components/native-chat/messages/rows/NativeChatProcessTimeline.fixture.tsx`

---

改动保留在当前工作区未提交，未触碰仓库里原有的其他未提交变更。
