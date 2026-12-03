# 全对话智能体模型与思考等级触发器统一及 Kernex 紧凑等宽轮播交付报告

本轮解决了两项输入框模型触发器体验问题：一是将全部真实对话智能体统一为「品牌图标 + 模型名 / 来源 · 思考等级 + 信号格」样式；二是将触发器文字区统一固定为选择 `Kernex` 时的紧凑宽度（`4.5rem`），无论切换长邮箱、长模型名还是任意思考等级，外框长度保持完全一致，超出部分自动按剩余空间收缩并平滑往返轮播。新版 ARM64 签名应用已替换安装至 `/Applications/Tavro.app` 并启动运行。

## 根因与变更要点

此前触发器在无 `model` 描述符、无 `effort` 选项或 `option.id !== 'effort'` 时会隐藏组件或省去等级文字与信号格；同时触发器宽度随账号和模型名自由拉伸，导致选 `Kernex` 时紧凑而选长邮箱时显得过宽。本轮改动统一了结构、尺寸与自适应轮播逻辑。

- **全智能体统一触发器结构**：在 `NativeChatSessionOptionPickers.tsx` 与 `NativeChatComposerActions.tsx` 中，当真实聊天会话尚未上报 `model` 描述符时按 `agent` 自动生成展示占位（保留 `launchPrompt` 弹窗的隐藏逻辑）；在 `native-chat-model-brand.ts` 与 `NativeChatModelIcon.tsx` 中补齐按 `agent` 回退的品牌图标。
- **思考等级与信号格全覆盖**：在 `native-chat-model-settings.ts` 与 `native-chat-session-option-set.ts` 中新增 `isEffortOption` 同时识别 `id === 'effort'` 与 `category === 'thought_level'`；对自定义 API 网关未显式返回 `reasoningLevels`（且未标记 `reasoningUnavailable`）的模型回退至可滑动五档；在 `use-native-chat-model-effort.ts` 与 `NativeChatSessionOptionPopover.tsx` 中接入 Antigravity 已登录账号展示与提供商切换，并对无多档模型统一输出 `Standard` 标签与五格轮廓信号格。
- **统一固定为 Kernex 紧凑等宽并自适应轮播**：在 `main.css` 与 `NativeChatPickerTrigger.tsx` 中，为触发器文字区 `[data-model-trigger-body]` 设定统一宽度 `4.5rem`（与 `GPT-6.1-Sol / Kernex · High` 完全一致）。模型名占满 `100%`，副标题采用弹性布局：思考等级保持 `shrink-0`（上限 `2.75rem`）永不挤压，来源/账号区设为 `flex: 0 1 auto; min-width: 0`，短文案（如 `Kernex · High`）紧贴静止，长账号（如 `c1762035794@gmail.com`）与长模型名自动按可用空间收缩并触发带 `7px` 右缘渐隐的平滑轮播。

## 视觉验收证据

以下浅色与深色截图由生产组件夹具 `ui/effort-slider:tieredShowcase` 实时渲染并归档，5 组触发器（`Kernex · High`、长邮箱 `Medium`、长模型名加长邮箱 `Extra high`、Gemini 账号 `Max` 与无多档 `Standard`）全部保持一致的 `Kernex` 紧凑等宽。

![紧凑等宽统一模型触发器浅色](./assets/2026-12-03-compact-unified-model-trigger/ui__effort-slider--tieredShowcase.light.png)

![紧凑等宽统一模型触发器深色](./assets/2026-12-03-compact-unified-model-trigger/ui__effort-slider--tieredShowcase.dark.png)

## 验证与安装记录

本轮全部 12 个改动文件通过格式、静态检查、全量前端类型检查、单元测试与明暗五场景截图验收，并已完成 ARM64 签名构建与正式替换安装。

- **静态检查与单测**：12 个改动文件 `oxfmt`、`oxlint` 均 0 警告 0 错误，全量 `pnpm tc:web` 0 错误；`effort-tier.test.ts`（2/2）、`native-chat-model-settings.test.ts`（4/4）与 `use-antigravity-provider-sources.test.ts`（2/2）共 8/8 通过。
- **构建与安装**：完成 ARM64 打包签名与 `codesign --verify --deep --strict` 深度校验，原子替换至 `/Applications/Tavro.app`（版本 `1.4.214-local.1796267104588.c276d0b22a8a`，ASAR SHA-256 `f4ec908d62ff7db7ac066ec336cc5ceb4f88a4536bd83bf2e0cae9006b0fd665`，前台运行 PID `1410`），临时 `dist/`、`out/` 与旧备份已清理，详见 [installation.json](./assets/2026-12-03-compact-unified-model-trigger/installation.json)。
