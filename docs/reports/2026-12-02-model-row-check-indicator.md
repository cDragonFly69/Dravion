# R97 模型列表右侧勾选指示器优化报告

日期：2026-12-02
范围：OT 桌面阶段，模型选择卡片右侧选中态样式与本机安装更新
结论：模型卡片右侧的圆形播放按钮已替换为选中项专属的简洁勾选图标，浅深主题视觉对齐已验证，`/Applications/Tavro.app` 已签名打包更新并重启运行。

## 1. 一句话结论

模型菜单每一行右侧原本的圆形播放图标已经移除，现在只保留固定宽度的对齐槽位，当前选中的模型行显示简洁的勾选图标，未选中行保持空白。改动消除了“播放/运行”的语义误导和多余圆圈噪声，与能力标签对齐更清爽，且已重新签名打包、替换安装版并启动运行。

## 2. 做完了什么

**替换模型卡片右侧的播放按钮为克制的勾选图标。** 此前每张模型卡片右侧都放了一个 28 像素圆形播放图标，选中项还是实心高反差白底黑图标，既容易误解为播放或执行按钮，又在每一行重复堆积视觉噪声。现在改为 20 像素固定对齐槽位，仅当前选中行渲染 16 像素 `Check` 图标，未选中行留空，确保右侧 `Thinking`、`Tools`、`Fast` 能力标签依然竖直对齐。改动放在 `src/renderer/src/components/ui/model-picker.tsx`。

**重新签名打包并更新本机安装版。** 使用与既有安装包一致的本地开发证书完成发布构建、签名验签、旧版备份与替换启动，不改动用户数据和密钥链权限。安装回执位于 `docs/reports/assets/2026-12-02-model-row-check-indicator/installation.json`。

## 3. 没做完什么

**全仓 `pnpm tc:web` 存在四处无关的既有类型错误。** 报错位于其他并发工作区改动过的 `NativeChatProcessTimeline.fixture.tsx`、`CompactAgentBrandAvatar.tsx` 和 `sidebar-activity-focus-filter` 文件，本次未顺带修改；本轮改动的 `src/renderer/src/components/ui/model-picker.tsx` 格式、lint 和 Electron 生产构建均为零报错。

**未执行 Apple 公证。** 本次使用本地开发证书签名安装，与此前本机开发安装包一致；对外分发仍需正式发布公证流程。

## 4. 证据

### 检查与构建

`src/renderer/src/components/ui/model-picker.tsx` 执行 `oxfmt` 与 `oxlint` 均 0 警告、0 报错（172 条规则）。`pnpm run build:release:javascript`、`pnpm run ensure:electron-runtime` 与 `node config/scripts/desktop-distribution/macos/build-mac-local.mjs --arm64 --dir` 全部退出码 0，生成版本 `1.4.214-local.1796211606551.c276d0b22a8a`（ASAR SHA-256 `10f6ce19c3ee4604f13c4d4502deb38831ac034add4b9a439a9fb64315ac41a7`），使用 `Apple Development: 8615085084938 (AMS33SRKPH)` 批量签名并在替换 `/Applications/Tavro.app` 后通过 `codesign --verify --deep --strict`。旧进程 PID 70845 正常退出、旧版备份在 `.dravion/backups/previous-1.4.214-local.1796211230060.c276d0b22a8a.app`，新进程 PID 80426 已稳定运行。

### 截图

以下截图来自无头 Chromium 渲染的真实生产组件夹具（浅深双主题，`providerBesideEffort` 与 `runningUpdated`，夹具服务已停止）。截图证明选中行右侧显示简洁勾选、未选中行留空且能力标签列整齐对齐。

![深色主题下模型卡片右侧仅选中行显示简洁勾选图标](assets/2026-12-02-model-row-check-indicator/native-chat__session__options__controls__NativeChatSessionOptionPickers--providerBesideEffort.dark.png)

![浅色主题下模型卡片右侧仅选中行显示简洁勾选图标](assets/2026-12-02-model-row-check-indicator/native-chat__session__options__controls__NativeChatSessionOptionPickers--providerBesideEffort.light.png)

## 6. 怎么自己复核

直接切换到当前运行中的 Tavro 窗口，点开输入区模型选择器即可看到更新后的列表样式；如需从仓库复核 lint 和组件截图，在仓库根目录运行下面命令。

```sh
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" pnpm exec oxlint src/renderer/src/components/ui/model-picker.tsx
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" pnpm fixtures:shot native-chat/session/options/controls/NativeChatOfficialModelCatalog:runningUpdated --theme both --out docs/reports/assets/2026-12-02-model-row-check-indicator
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" pnpm fixtures:shot --stop
```

## 7. 参考

- 阶段文档与完整完成记录：`docs/milestones/OT-desktop.md`（`#model-row-check-indicator-20261202`）
- 呈现规范：`docs/reporting.md`
- 需求编号：R97
- 安装回执：`docs/reports/assets/2026-12-02-model-row-check-indicator/installation.json`

---

源码与报告留在当前工作区，未提交或推送；`/Applications/Tavro.app` 已更新至 `1.4.214-local.1796211606551.c276d0b22a8a` 并重启运行。
