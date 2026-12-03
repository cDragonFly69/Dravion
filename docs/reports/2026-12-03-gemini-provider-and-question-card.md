# Gemini/Antigravity 提供商接入与新版「询问卡片」落地交付报告

本轮同时完成两项功能落地并安装至 `/Applications/Tavro.app`：打通已登录 Gemini / Antigravity 账号在模型菜单和「选择提供商」中的选择与调用链路；按已确认草图并严格沿用 Tavro 整体主题色系重做 Agent「询问卡片」与收起提醒条。

## 变更要点

两项改动均直接使用现有运行时 RPC 与语义化主题变量，确保视觉风格与深浅色主题完全一致。

- **Gemini / Antigravity 账号接入与调用**：新增 `use-antigravity-provider-sources.ts`，通过本机运行时 `accounts.antigravityList` / `accounts.antigravitySelect` 读取并切换已登录的 Antigravity / Gemini 账号。更新 `NativeChatModelSources.tsx`、`NativeChatModelSourceList.tsx`、`use-native-chat-model-browser.ts`、`use-native-chat-cc-switch.ts`、`NativeChatModelRoutePicker.tsx`、`NativeChatProviderField.tsx`、`NativeChatSessionOptionPopover.tsx` 与 `open-model-route-chat.ts`：
  - 「选择提供商」弹窗新增第三组 **Gemini · Antigravity**（带 Google/Gemini 图标与已登录订阅账号）。
  - 点击左侧 Google 品牌栏时自动关联已登录的 Antigravity / Gemini 账号并展示公开 Gemini 型号目录。
  - 在 Codex / Claude 会话中选中 Gemini 账号与型号后，点击「在新对话中使用」会先激活该账号再启动新 Antigravity / Gemini 会话；在已有 Antigravity 会话中点选账号可直接切换。
- **新版 Agent「询问卡片」（完全跟随 Tavro 整体配色）**：更新 `NativeChatQuestionCardHeader.tsx`、`NativeChatQuestionOption.tsx`、`NativeChatQuestionAnswerField.tsx`、`NativeChatQuestionCardParts.tsx`、`NativeChatQuestionCard.tsx` 与 `NativeChatPromptCollapse.tsx`，并在 `zh` / `en` / `zh-Hant` 补齐词条：
  - **可直跳步骤胶囊 + 一键采纳推荐**：多步向导顶部直接展示带绿勾完成态的可点击步骤胶囊，并在全步骤均有推荐项时提供「一键采纳推荐」。
  - **选方案 + 补充说明共存**：选中方案后在底部输入框输入文字不再清空已选方案，输入框自动切换为「附言」模式并随所选方案一并提交；未选方案时仍为纯自定义回答。
  - **方案卡片与按需预览**：采用 `border-question-card-border`、`border-question-option-border`、`bg-accent`、`bg-chat-code-surface` 等既有主题令牌；带预览内容的未选方案提供独立「预览 / 收起预览」按钮，选中时自动展开。
  - **底栏提示与收起提醒条**：底栏左侧提示快捷键（`1–N 速选 · Enter 确认 · Esc 收起`）或「已选方案 + 补充说明」状态；收起后在输入框上方呈现带呼吸灯的「等待你确认」提醒条。

## 视觉验收证据

以下浅色与深色截图由生产组件夹具直接渲染并归档，确认色彩、边框与排版与 Tavro 整体深浅色主题一致。

### 新版「询问卡片」与收起提醒条（浅色 / 深色）

![询问卡片浅色](./assets/2026-12-03-gemini-provider-and-question-card/native-chat__prompts__NativeChatQuestionCard--multiStepShowcase.light.png)

![询问卡片深色](./assets/2026-12-03-gemini-provider-and-question-card/native-chat__prompts__NativeChatQuestionCard--multiStepShowcase.dark.png)

### 「选择提供商」接入 Gemini · Antigravity（浅色 / 深色）

![选择提供商浅色](./assets/2026-12-03-gemini-provider-and-question-card/native-chat__session__options__controls__NativeChatModelSources--busySelectable.light.png)

![选择提供商深色](./assets/2026-12-03-gemini-provider-and-question-card/native-chat__session__options__controls__NativeChatModelSources--busySelectable.dark.png)

## 验证与安装记录

20 个修改文件通过 `oxfmt`、`oxlint`（0 错误 0 警告）与定向 Web 类型检查（0 错误），2 个测试文件共 12 项单元测试全部通过（`use-antigravity-provider-sources.test.ts` 2/2、`NativeChatQuestionCard.test.tsx` 10/10）。

- **构建与签名**：执行 `build:desktop:assets`、`ensure:electron-runtime` 与 `build-mac-local.mjs --arm64 --dir`，`codesign --verify --deep --strict` 通过。
- **正式安装**：版本 `1.4.214-local.1796263657434.c276d0b22a8a` 已原子替换至 `/Applications/Tavro.app`，ASAR SHA-256 为 `2fbbbf6ad335babb1d57b09c7f8e40389908f47d22e5426ba255129e297f67ce`，前台进程 PID `12167` 正常运行，`dist/`、`out/` 与旧备份包已清理。详见 [installation.json](./assets/2026-12-03-gemini-provider-and-question-card/installation.json)。
