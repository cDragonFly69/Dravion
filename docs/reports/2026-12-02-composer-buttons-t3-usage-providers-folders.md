# 发送/暂停按钮、T3 Code 用量弹窗与智能体提供方及侧栏文件夹徽标交付报告

本次交付直接落地四项桌面端改造，并已重新构建、本地签名、原子替换 `/Applications/Tavro.app` 后以前台模式启动。所有改动均遵守源码复用优先原则，完整保留 T3 Code MIT 许可归属与来源登记。

## 变更概述

本次同时解决输入区主按钮观感、T3 Code 用量与智能体提供方在主界面缺少直达入口、以及侧边栏文件夹图标风格不统一四个问题。每项改造均在深浅两套主题下逐图核验。

- **输入区发送与暂停/停止按钮**：在 [button.tsx](../../src/renderer/src/components/ui/button.tsx) 新增 `composer-send` 与 `composer-stop` 变体，并在 [NativeChatComposerPrimaryButton.tsx](../../src/renderer/src/components/native-chat/composer/controls/NativeChatComposerPrimaryButton.tsx) 与 [NativeChatComposerActions.tsx](../../src/renderer/src/components/native-chat/composer/controls/NativeChatComposerActions.tsx) 接入五种清晰状态（空草稿柔和灰、就绪高对比黑白圆钮、运行中双环微脉冲加圆角停机方块、停止中旋转加载态、引导态）。
- **T3 Code 用量总览弹窗与限制视图**：移植 `pingdotgg/t3code@34846ca8d66b`（MIT）的配额进度与配速算法到 [usage-limits.ts](../../src/renderer/src/components/stats/t3-code/usage-limits.ts)、[UsageLimitsPanel.tsx](../../src/renderer/src/components/stats/t3-code/UsageLimitsPanel.tsx) 和 [T3UsageModal.tsx](../../src/renderer/src/components/stats/t3-code/T3UsageModal.tsx)。在主界面底栏新增常驻「用量」按钮（[StatusBarUsageArea.tsx](../../src/renderer/src/components/status-bar/StatusBarUsageArea.tsx)），在左侧 App Rail 新增柱状图「用量」入口（[DravionToolsNavigation.tsx](../../src/renderer/src/components/dravion-tools/DravionToolsNavigation.tsx)），同时将底栏配额浮层的「用量详情」与设置页「弹窗总览」统一指向该弹窗。
- **T3 Code 双栏智能体提供方面板**：移植 `pingdotgg/t3code@34846ca8d66b`（MIT）的 `ProviderSettingsPanel.tsx`、`ProviderInstanceCard.tsx` 与 `providerStatus.ts` 到 [T3AgentProvidersPanel.tsx](../../src/renderer/src/components/settings/accounts/t3-providers/T3AgentProvidersPanel.tsx) 与 [provider-status.ts](../../src/renderer/src/components/settings/accounts/t3-providers/provider-status.ts)，接入 [AccountsPane.tsx](../../src/renderer/src/components/settings/accounts/AccountsPane.tsx) 并放宽设置内容区宽度，统一展示 CLI 检测、登录状态圆点、多账号管理、CC Switch API 来源与一键跳转「用量与限制」。
- **侧栏项目文件夹徽标重塑**：在 [project-header-identity.tsx](../../src/renderer/src/components/sidebar/worktree-list/rows/project-header-identity.tsx) 将细线霓虹空心文件夹与文件夹项目组的杂乱树形图标统一替换为 20px 双色圆角文件夹徽标，与下方 20px 会话品牌徽标保持一致的几何尺度与柔化明暗配色。

## 视觉验证截图

以下截图均由生产组件夹具在深色与浅色主题下渲染并永久归档于 `docs/reports/assets/2026-12-02-composer-buttons-t3-usage-providers-folders/`。

### 1. 发送与暂停/停止按钮

![发送与暂停按钮（深色）](assets/2026-12-02-composer-buttons-t3-usage-providers-folders/native-chat__composer__controls__NativeChatComposerPrimaryButton--states.dark.png)

![发送与暂停按钮（浅色）](assets/2026-12-02-composer-buttons-t3-usage-providers-folders/native-chat__composer__controls__NativeChatComposerPrimaryButton--states.light.png)

### 2. T3 Code 用量总览弹窗（费用与配额限制）

![T3 Code 用量弹窗费用总览（深色）](assets/2026-12-02-composer-buttons-t3-usage-providers-folders/stats__t3-code__T3UsageModal--costOverview.dark.png)

![T3 Code 用量弹窗配额限制（深色）](assets/2026-12-02-composer-buttons-t3-usage-providers-folders/stats__t3-code__T3UsageModal--limitsOverview.dark.png)

![T3 Code 用量弹窗费用总览（浅色）](assets/2026-12-02-composer-buttons-t3-usage-providers-folders/stats__t3-code__T3UsageModal--costOverview.light.png)

### 3. T3 Code 智能体提供方面板

![T3 Code 智能体提供方双栏面板（深色）](assets/2026-12-02-composer-buttons-t3-usage-providers-folders/settings__accounts__t3-providers__T3AgentProvidersPanel--desktop.dark.png)

![T3 Code 智能体提供方双栏面板（浅色）](assets/2026-12-02-composer-buttons-t3-usage-providers-folders/settings__accounts__t3-providers__T3AgentProvidersPanel--desktop.light.png)

### 4. 侧栏项目文件夹徽标

![侧栏项目文件夹徽标（深色）](assets/2026-12-02-composer-buttons-t3-usage-providers-folders/sidebar__worktree-list__rows__ProjectHeaderIdentity--emblems.dark.png)

![侧栏项目文件夹徽标（浅色）](assets/2026-12-02-composer-buttons-t3-usage-providers-folders/sidebar__worktree-list__rows__ProjectHeaderIdentity--emblems.light.png)

## 自动化验证与安装回执

所有受影响源码与新增单测在打包前完成格式化、静态检查、类型校验与回归测试，随后完成 ARM64 本地签名打包、替换安装与临时目录清理。

- **格式与 Lint**：`oxfmt --write` 与 `oxlint` 扫描 26 个修改及新增文件，结果 0 错误、0 警告。
- **单元测试与回归**：5 个测试文件共 15 项测试全部通过，包含新增的 [usage-limits.test.ts](../../src/renderer/src/components/stats/t3-code/usage-limits.test.ts)（3 项）与 [provider-status.test.ts](../../src/renderer/src/components/settings/accounts/t3-providers/provider-status.test.ts)（3 项），以及既有 `app-rail-overflow.test.ts`、`UsageRosterPanel.test.tsx`、`account-provider-preferences.test.ts`。
- **Web 类型检查**：`pnpm tc:web` 对本次 26 个文件无任何类型错误（其余报错为既有未涉及文件）。
- **macOS ARM64 构建、签名与安装**：`build:desktop:assets` + `ensure:electron-runtime` + `build-mac-local.mjs --arm64 --dir` 成功，签名耗时 9.46 秒，`codesign --verify --deep --strict` 在构建目录与 `/Applications/Tavro.app` 均返回 `valid on disk`。已安装版本为 `1.4.214-local.1796215005001.c276d0b22a8a`，ASAR SHA-256 为 `ff3366c73c4ea12c548ca16e38d7f27f7a342c80068fdfa8a26e13617f191987`，前台主进程 PID `65595`、同版本守护进程 PID `65955` 运行正常，`dist/`、`out/` 与旧备份 `.app` 均已删除。详见 [installation.json](assets/2026-12-02-composer-buttons-t3-usage-providers-folders/installation.json)。
