# 模型与思考等级触发器样式统一与超长自动轮播

- **日期**：2026-12-03
- **状态**：已完成（代码与组件级验证通过，待按需重新打包桌面端）
- **关联需求**：统一各对话与智能体的输入框模型选择器外观，对齐红框基准尺寸，并对超长模型名与供应商名提供自动轮询轮播。

## 摘要

此前部分对话与智能体在输入框底部只显示纯文本模型名或缺失思考等级信号格，原因是触发器渲染、CSS 样式和信号格组件分别对「已显式选择模型」和「已上报非默认思考等级」做了前置门控。本次改动移除了这些分支门控，让所有对话统一渲染双行模型与思考等级触发器，尺寸与间距严格对齐红框基准，并在模型名或供应商名超出宽度上限时自动启用平滑往返轮询轮播。

## 根因定位

在排查现有代码后，发现造成各对话触发器样式不一致的原因有三处：

1. **未显式选模型时退化为纯文本**：在 `NativeChatPickerTrigger.tsx` 中，当 `model.picked` 为 `false`（例如默认模型、回退模型或会话尚未显式切换模型）时，组件跳过双行布局、品牌图标、信号格和右侧分隔线，仅渲染单行截断文本。
2. **CSS 样式仅对已选状态生效**：在 `main.css` 中，`[data-variant='model-picker']` 的 `max-width: 13.5rem`、内边距和双行字号原本带有 `[data-model-picked='true']` 属性选择器，导致未显式选择的对话无法套用红框尺寸规范。
3. **默认思考等级隐藏信号格与单向截断**：`use-native-chat-model-effort.ts` 在 `effort.valueSource === 'unknown'` 时返回空 `meter`，且 `ModelPickerEffortMeter` 在 `active === -1`（即 `default` 默认档位）时直接返回 `null`；同时模型名此前仅使用 `truncate` 静态省略，供应商名仅在悬停时滚动。

## 改动清单

| 文件 | 变更说明 |
| --- | --- |
| [NativeChatPickerTrigger.tsx](../../src/renderer/src/components/native-chat/session/options/controls/NativeChatPickerTrigger.tsx) | 移除 `model.picked` 退化分支，所有模型触发器统一渲染图标、双行信息、思考等级信号格、快慢速图标与下拉箭头；新增 `AutoMarqueeText` 通过 `ResizeObserver` 检测溢出并驱动自动轮播。 |
| [use-native-chat-model-effort.ts](../../src/renderer/src/components/native-chat/session/options/controls/use-native-chat-model-effort.ts) | 只要存在可选思考等级即构建 `meter`，不再因 `valueSource === 'unknown'` 隐藏；缺少显式档位标签时回退显示多语言「默认（`modelRoute.defaultEffort`）」；`summary` 始终保留完整详情。 |
| [model-picker-thinking.tsx](../../src/renderer/src/components/ui/model-picker-thinking.tsx) | 允许 `active === -1`（默认档位）时渲染低透明度的完整信号格占位，不再返回 `null`，保持各对话触发器视觉结构一致。 |
| [main.css](../../src/renderer/src/assets/main.css) | 移除 `[data-model-picked='true']` 样式门控，统一宽度上限（整体 `13.5rem`、模型名 `7.25rem`、供应商名 `5.5rem`）；将跑马灯改为溢出时自动往返轮播，并在 `prefers-reduced-motion: reduce` 下自动停止动画。 |

## 验证记录

全部静态检查、单元测试与双主题组件截图均已通过：

- 格式化与 Lint：`oxfmt --write` 与 `oxlint` 对全部改动文件 0 警告、0 错误。
- 架构规则扫描：`ast-grep scan --config config/sgconfig.yml --min-severity warning` 针对 `native-chat` 样式与组件规范 0 违例。
- 类型检查：`tsc -p config/tsconfig.web.json --noEmit` 改动文件 0 类型错误。
- 单元测试：`native-chat-model-settings.test.ts` 2/2 通过。
- 组件截图：`fixtures-shot.mjs` 生成暗色/亮色双主题 2x 截图并逐张人工核对，确认默认、路由、窄容器、无思考等级及快速模式下的触发器尺寸与对齐完全一致。

## 视觉证据

亮色主题下的默认原生配置与第三方路由配置（模型名、供应商、思考等级与信号格完整对齐）：

![原生配置亮色](./assets/2026-12-03-model-picker-trigger-unify/native-chat__session__options__controls__NativeChatSessionOptionPickers--native.light.png)

![路由配置亮色](./assets/2026-12-03-model-picker-trigger-unify/native-chat__session__options__controls__NativeChatSessionOptionPickers--routed.light.png)

暗色主题下的路由配置、快速模式与窄容器表现（尺寸统一，超出宽度上限时自动启用平滑轮播）：

![路由配置暗色](./assets/2026-12-03-model-picker-trigger-unify/native-chat__session__options__controls__NativeChatSessionOptionPickers--routed.dark.png)

![快速模式暗色](./assets/2026-12-03-model-picker-trigger-unify/native-chat__session__options__controls__NativeChatSessionOptionPickers--codexFast.dark.png)

![窄容器暗色](./assets/2026-12-03-model-picker-trigger-unify/native-chat__session__options__controls__NativeChatSessionOptionPickers--narrow.dark.png)

无思考等级声明的模型同样保持统一的双行红框尺寸：

![无思考等级亮色](./assets/2026-12-03-model-picker-trigger-unify/native-chat__session__options__controls__NativeChatSessionOptionPickers--noEffort.light.png)
