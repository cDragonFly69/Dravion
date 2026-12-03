# Antigravity 账号模型同步与图标替换修复报告

日期：2026-12-03。范围：模型选择器 Antigravity 账号模型目录同步与 Antigravity 图标替换。

## 1. 一句话结论

模型选择器在 Antigravity 会话和切到 Antigravity 提供商时，现在会直接同步当前 Antigravity 账号通过本机运行时获取到的真实模型列表，不再回退显示静态公开的 Gemma／Gemini 列表；品牌栏、模型行、提供商按钮和选择提供商弹窗的图标也已统一替换为 Antigravity 图标。定向格式、静态检查、单元测试和组件双主题截图已完成，尚未重新打包替换 `/Applications/Tavro.app`。

## 2. 做完了什么

### 同步 Antigravity 账号真实模型列表

此前在打开 Antigravity 会话的模型菜单或点击左侧 Google 品牌栏时，`NativeChatModelRoutePicker` 将 `app === 'antigravity'` 误判为走 `useOfficialModelCatalog('codex', 'google')`，导致丢弃了会话与本机运行时获取到的账号模型，反而展示静态目录里的 `gemma-4-31b-it`、`gemma-4-26b-a4b-it` 等非账号模型。

- 在 `src/renderer/src/components/native-chat/session/options/controls/use-antigravity-provider-sources.ts` 中接入 `readModelMenuCatalog`（调用 `agentSession.modelCatalog` 的 `agent: 'antigravity'` 与 `waitForListing: true`），同步当前登录 Antigravity 账号的真实模型及推理等级；切换账号或刷新时自动清理旧缓存并重新拉取。
- 在 `src/renderer/src/components/native-chat/session/options/controls/NativeChatModelRoutePicker.tsx`、`NativeChatSessionOptionPopover.tsx` 与 `use-native-chat-model-browser.ts` 中，将 `antigravity` 路由与静态 CC Switch 公开目录彻底解耦：优先使用当前 Antigravity 会话实时获取的模型列表，跨会话浏览时使用本机 `antigravity` 账号目录；打开和刷新 Antigravity 菜单时也会触发 `onDemandModels`。
- 在 `src/renderer/src/components/native-chat/session/options/controls/NativeChatModelCombobox.tsx` 中为 Antigravity 账号目录开启 `showAllChoices`，避免把 Antigravity 账号内包含的 Claude 或 Orchestrator 等非 `gemini` 前缀模型过滤掉。

### 替换为 Antigravity 图标

此前 `NativeChatModelIcon.tsx` 在 `google` 分支渲染了通用 Gemini 四角星图标。现已改为加载仓内 `src/shared/agent-icons/antigravity.png`，左侧品牌栏、模型列表行、底部提供商按钮、选择提供商弹窗以及输入框触发按钮均已统一显示 Antigravity 图标。

## 3. 没做完什么

**未重新打包替换本机安装版。** 本轮完成了源码修复、格式与静态检查、单元测试和双主题组件截图，未再次打包替换 `/Applications/Tavro.app`；确认后可直接打包安装生效。

**全量 `tc:web` 存在 3 处与本轮无关的既存类型错误。** 报错全部位于未修改的 `NativeChatPaneHeader.fixture.tsx`，本轮修改的 7 个文件均为 0 类型错误。

## 4. 证据

七份修改文件的格式与静态检查全部通过：`oxfmt` 7/7 通过，`oxlint` 0 警告 0 错误。

单元测试 `src/renderer/src/components/native-chat/session/options/controls/use-antigravity-provider-sources.test.ts` 3/3 通过，覆盖账号映射、空列表回退及 `antigravityModelsFromCatalog` 账号模型提取。

生产组件夹具 `native-chat/session/options/controls/NativeChatModelSources:busySelectable` 在浅色与深色主题下各生成 1 张截图，确认提供商列表中 `Gemini · Antigravity` 账号已显示 Antigravity 图标。

![选择提供商浅色截图（Antigravity 图标）](assets/2026-12-03-antigravity-model-sync-and-icon/native-chat__session__options__controls__NativeChatModelSources--busySelectable.light.png)

![选择提供商深色截图（Antigravity 图标）](assets/2026-12-03-antigravity-model-sync-and-icon/native-chat__session__options__controls__NativeChatModelSources--busySelectable.dark.png)

## 6. 用户怎么自己复核

在仓库根目录运行以下命令可复现本轮格式、静态检查与单元测试。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
pnpm exec oxfmt --check \
  src/renderer/src/components/native-chat/session/options/controls/use-antigravity-provider-sources.ts \
  src/renderer/src/components/native-chat/session/options/controls/use-antigravity-provider-sources.test.ts \
  src/renderer/src/components/native-chat/session/options/controls/NativeChatModelIcon.tsx \
  src/renderer/src/components/native-chat/session/options/controls/NativeChatModelCombobox.tsx \
  src/renderer/src/components/native-chat/session/options/controls/NativeChatModelRoutePicker.tsx \
  src/renderer/src/components/native-chat/session/options/controls/NativeChatSessionOptionPopover.tsx \
  src/renderer/src/components/native-chat/session/options/controls/use-native-chat-model-browser.ts
pnpm exec oxlint \
  src/renderer/src/components/native-chat/session/options/controls/use-antigravity-provider-sources.ts \
  src/renderer/src/components/native-chat/session/options/controls/use-antigravity-provider-sources.test.ts \
  src/renderer/src/components/native-chat/session/options/controls/NativeChatModelIcon.tsx \
  src/renderer/src/components/native-chat/session/options/controls/NativeChatModelCombobox.tsx \
  src/renderer/src/components/native-chat/session/options/controls/NativeChatModelRoutePicker.tsx \
  src/renderer/src/components/native-chat/session/options/controls/NativeChatSessionOptionPopover.tsx \
  src/renderer/src/components/native-chat/session/options/controls/use-native-chat-model-browser.ts
pnpm test src/renderer/src/components/native-chat/session/options/controls/use-antigravity-provider-sources.test.ts --maxWorkers=2
```

## 7. 参考

- 修改源码：`src/renderer/src/components/native-chat/session/options/controls/use-antigravity-provider-sources.ts`、`NativeChatModelRoutePicker.tsx`、`NativeChatSessionOptionPopover.tsx`、`NativeChatModelCombobox.tsx`、`NativeChatModelIcon.tsx`、`use-native-chat-model-browser.ts`。
- 图标资源：`src/shared/agent-icons/antigravity.png`。
