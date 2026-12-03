# 模型选择器按参考图 1:1 视觉还原 报告

日期：2026-12-02
范围：聊天输入框的模型选择弹层（左侧品牌栏、模型卡片行、提供商下拉与底部思考等级栏）
结论：可以用，弹层已按最新参考图完成 1:1 布局和官方彩色图标还原，深浅色主题均已通过离屏截图与类型检查。

## 1. 一句话结论

模型选择弹层已按参考图完整重排：左侧改为带品牌名称和官方彩色图标的宽栏，底部固定“全部”入口；右侧模型行改为带紫色选中框、能力标签（Thinking / Fast / Tools）和圆形播放按钮的卡片；底栏并排放置提供商选择、思考等级（Thinking）滑动条和快速模式开关；点开提供商弹出带“管理提供商”、可用状态绿点与模型数量徽章的卡片。这次通过组件离屏截图、oxlint 与 web 端 `tsc --noEmit` 验证，尚未在完整 Electron 应用里手点。

## 2. 做完了什么

**官方英文品牌名与官方图标。** 左侧品牌栏统一使用各厂商官方英文名称（OpenAI、Claude、Google、xAI、DeepSeek、Zhipu、Qwen、Kimi、MiniMax、Mistral），去掉中文音译名。Claude 改回官方橙色星花图标，Google 改用官方 Gemini 彩色星芒图标；DeepSeek、Zhipu、Qwen、Kimi、Mistral 使用 `@lobehub/icons-static-svg@1.107.0`（MIT）官方彩色 SVG，已登记到 `docs/source-provenance.md`。改动落在 `NativeChatModelIcon.tsx` 与 `native-chat-model-brand.ts`。

**按已登录账号与已配置 API 动态出现，并复用 T3 Code 提供方状态分级。** 移除了 `use-native-chat-model-browser.ts` 中硬编码展示全部 11 个品牌的逻辑，改为只按当前客户端、已登录账号和 CC Switch 已配置 API 提供商动态生成左侧品牌列表。左侧底部与“选择提供商”面板底部均增加“+ 添加 / 添加提供商或登录账号”入口，直接跳转至账号与提供方设置页。提供方状态圆点与分级逻辑直接移植自 `pingdotgg/t3code@34846ca8d66b90e6da7323c447e24c2631e50cf9`（MIT）的 `providerStatus.ts`，落在 `t3-provider-status.ts`、`NativeChatModelSourceList.tsx`、`NativeChatModelSources.tsx` 和 `NativeChatModelRouteSidebar.tsx`。

**搜索框与模型卡片行。** 搜索框改为圆角独立输入条，占位符更新为“搜索模型、提供商或能力…”。模型列表项改为圆角卡片：左侧官方图标、型号与发行商（选中项附“最新”标记）、竖线分隔的简介、右侧彩色能力胶囊（Thinking / Fast / Tools）以及圆形播放按钮，当前选中行带紫色边框与柔和紫底。改动落在 `model-picker.tsx`、`command-list-variants.ts`、`NativeChatModelCapabilities.tsx` 和 `NativeChatModelCombobox.tsx`。

**提供商下拉面板与底栏重构。** 弹层加宽至 `44rem`（高 `27rem`），底栏三段并排：左侧“提供商”与信息图标、中间“思考等级（Thinking）”滑动条、右侧闪电图标与胶囊开关（当会话支持快速模式时显示）。点开提供商后上方弹出带小箭头的“选择提供商”卡片，顶部提供“管理提供商”与刷新按钮，列表项展示官方图标、绿色“可用”圆点、勾选标记与模型数量徽章。改动落在 `NativeChatProviderField.tsx`、`NativeChatModelSources.tsx`、`NativeChatModelSourceList.tsx`、`NativeChatReasoningCard.tsx`、`NativeChatSessionSpeedButton.tsx`、`effort-slider.tsx`、`effort-slider.module.css` 与 `NativeChatSessionOptionPopover.tsx`。

**中英文文案。** 补充了搜索占位符、品牌短名、能力胶囊、提供商状态与模型数量计数文案，落在 `zh.json` 和 `en.json`。

## 3. 没做完什么

**没跑 `pnpm check:changed` 门禁。** 本机 pnpm 切换到 12.18.0 时报 `ENOEXEC`，改为直接执行 `oxfmt`、`oxlint` 和 `tsc -p config/tsconfig.tc.web.json --noEmit`，全部零错误通过。需修好本机 pnpm 12.18.0 后补跑完整门禁。

## 4. 证据

### 测试

本次仅涉及 UI 排布与图标资产，按仓库规则未新增单测。以下命令全部通过：

```sh
node_modules/.bin/oxlint src/renderer/src/components/native-chat/session/options/controls/*.tsx src/renderer/src/components/ui/model-picker.tsx src/renderer/src/components/ui/command-list-variants.ts src/renderer/src/components/ui/effort-slider.tsx
node_modules/.bin/tsc -p config/tsconfig.tc.web.json --noEmit
```

### 构建与安装

已完成完整 Electron 生产构建（主进程 14,687 模块、preload 451 模块、renderer 444 chunk）与 macOS ARM64 本机开发签名打包，最新版本 `1.4.214-local.1796199488713.c276d0b22a8a`。旧版 `/Applications/Tavro.app` 已移至废纸篓，新版已安装到 `/Applications/Tavro.app`，通过 `codesign --verify --deep --strict` 深度签名校验并已启动。

### 截图

以下为组件 fixture 的无头 Chromium 2x 截图（使用模拟的 CC Switch 数据 “Fixture API”），验证了深浅色主题下的布局、官方彩色图标、卡片行样式和提供商弹出层交互；不代表真实登录账号的拉取结果。

![深色主题：模型选择器主视图](assets/2026-12-02-provider-beside-effort-slider/providerBesideEffort.dark.png)

![深色主题：点开提供商后的“选择提供商”面板](assets/2026-12-02-provider-beside-effort-slider/providerSourcesOpen.dark.png)

![浅色主题：模型选择器主视图](assets/2026-12-02-provider-beside-effort-slider/providerBesideEffort.light.png)

## 5. 怎么自己复核

```sh
node config/scripts/component-fixtures/fixtures-shot.mjs 'native-chat/session/options/controls/NativeChatSessionOptionPickers:provider*' --theme both --scale 2
```

## 6. 参考

- 呈现规范：`docs/reporting.md`
- 源码来源：`docs/source-provenance.md`

---

未提交，所有改动留在当前工作区。
