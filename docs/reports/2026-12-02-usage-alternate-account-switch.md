# 状态栏额度归 0 时备用账号提示与一键切换 报告

日期：2026-12-02
范围：状态栏使用量胶囊与使用量面板（Codex / Claude 多账号）
结论：可以用，当前账号额度归 0 且同提供方下有其他可用账号时，底栏显示 `0% (+N)`，面板内提供“一键切换”直达剩余额度最高的账号。

## 1. 一句话结论

当 Codex 或 Claude 当前激活账号的限额窗口用完（显示 0%），但同一提供方下还有其他已登录账号存在剩余额度时，底部状态栏会在 `0%` 后追加柔和绿色的 `(+N)` 提示并附带悬停说明；点开使用量面板后，对应提供方下方会直接显示“当前账号已用完，另有 N 个账号可用（最高 XX%）”提示条和“一键切换”按钮，点击即可切换到剩余额度最高的账号并自动刷新状态。本次通过组件离屏截图、oxlint 和 web 端类型检查验证，尚未重新打包替换桌面安装版。

## 2. 做完了什么

**备用账号剩余额度聚合。** 新增纯函数模块 `alternate-account-quota.ts`，当主账号最紧窗口达到 100% 已用（剩余 0%）时，扫描同提供方下 `inactiveCodexAccounts` / `inactiveClaudeAccounts` 的最新额度，过滤出剩余大于 0% 的账号并选出最高剩余额度账号作为推荐切换目标。

**状态栏 `0% (+N)` 角标与悬停提示。** `StatusBarProviderSegment.tsx` 新增 `alternateQuota` 展示，同时同步传入 `StatusBarUsageArea.tsx` 的离屏宽度测量容器以保证状态栏折叠计算准确；悬停提示中补充可用账号数量与最高剩余比例。

**使用量面板内联提示条与一键手动切换。** 新增 `UsageQuickSwitchBanner.tsx` 并在 `UsageRosterPanel.tsx` 对应提供方行下方渲染；`StatusBarUsageArea.tsx` 接入现有 `selectCodexProviderAccount` / `selectClaudeProviderAccount`，切换成功后同步本地设置、触发额度刷新并弹出 toast 提示。文案落在 `zh.json` 和 `en.json` 的 `statusBar.usage` 下。

## 3. 没做完什么

**Antigravity 多账号备用额度暂未接入 `(+N)`。** 当前 `RateLimitState` 仅包含 `inactiveCodexAccounts` 和 `inactiveClaudeAccounts` 的多账号额度缓存，Antigravity 多账号切换需后续补齐备用账号额度缓存后即可直接复用同一套 UI。

## 4. 证据

### 构建与安装

已完成完整构建（CLI、Electron 主进程 14,687 模块、preload 451 模块、renderer 448 chunk、mobile-web）与 macOS ARM64 本机开发签名打包，版本 `1.4.214-local.1796209218487.c276d0b22a8a`。旧版 `/Applications/Tavro.app` 已移至废纸篓，新版已安装到 `/Applications/Tavro.app`，通过 `codesign --verify --deep --strict` 深度签名校验并已启动。

### 测试

```sh
node_modules/.bin/oxlint src/renderer/src/components/status-bar/StatusBarUsageArea.tsx src/renderer/src/components/status-bar/usage/alternate-account-quota.ts src/renderer/src/components/status-bar/usage/UsageQuickSwitchBanner.tsx src/renderer/src/components/status-bar/usage/StatusBarProviderSegment.tsx src/renderer/src/components/status-bar/usage/UsageRosterPanel.tsx src/renderer/src/components/status-bar/usage/AlternateAccountQuota.fixture.tsx
node_modules/.bin/tsc -p config/tsconfig.tc.web.json --noEmit
```

### 截图

以下为组件 fixture 在无头 Chromium 下的 2x 截图（使用模拟的 Codex 0% + 2 个备用账号数据），验证了浅色与深色主题下的 `0% (+2)` 状态栏显示及“一键切换”内联提示条；不代表真实网络切换过程。

![浅色主题：状态栏 0% (+2) 与面板一键切换](assets/2026-12-02-usage-alternate-account-switch/depletedWithAlternates.light.png)

![深色主题：状态栏 0% (+2) 与面板一键切换](assets/2026-12-02-usage-alternate-account-switch/depletedWithAlternates.dark.png)

## 5. 怎么自己复核

```sh
node config/scripts/component-fixtures/fixtures-shot.mjs 'status-bar/usage/AlternateAccountQuota:depletedWithAlternates' --theme both --scale 2
```

---

未提交，改动留在当前工作区。
