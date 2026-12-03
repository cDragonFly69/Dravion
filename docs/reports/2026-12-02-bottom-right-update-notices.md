# R97 右下角应用与 CLI 更新提示报告

日期：2026-12-02  
范围：R97 右下角版本更新提示（`r97-bottom-right-update-notices-20261201`）  
结论：两类更新提示已接入共享的右下角通知堆栈，Electron Vite 生产构建通过。

## 1. 一句话结论

Tavro 和 Agent CLI 有更新时，现在可以在右下角同时看到各自的提示卡。两张卡分别关闭，更新按钮继续走原有的应用下载或 CLI 更新流程。浅色与深色组件截图均生成，Electron Vite 生产构建及 preload、renderer boot graph 校验通过。增量门禁仍有 9 项既存类型、ratchet 和本地化失败；本轮没有打包签名或替换已安装应用。

## 2. 做完了什么

**应用更新卡。** 右下角卡片显示 Tavro 版本和发行说明入口，并复用原有应用下载、安装和关闭状态；系统包管理器安装的 Tavro 仍显示原有限制说明。[UpdateAvailableCardContent.tsx](../../src/renderer/src/components/maintenance/update-card/UpdateAvailableCardContent.tsx) 与 [UpdateCardStateContent.tsx](../../src/renderer/src/components/maintenance/update-card/UpdateCardStateContent.tsx) 负责卡片内容和状态映射。

**CLI 更新卡。** 卡片显示 CLI 产品名与当前／可更新版本；多个 CLI 的展开列表、不可自动更新时的手动命令、更新运行状态和失败重试沿用已有流程。它独立记忆关闭状态，不会关闭下面的 Tavro 更新卡。[AgentCliUpdateCard.tsx](../../src/renderer/src/components/agent-cli-update/AgentCliUpdateCard.tsx) 与 [AgentCliUpdateToast.tsx](../../src/renderer/src/components/agent-cli-update/AgentCliUpdateToast.tsx) 负责展示和操作。

**右下角堆叠。** 应用卡和 CLI 卡已加入同一通知堆栈，CLI 卡在上、Tavro 应用卡在下；[AppNotificationCards.tsx](../../src/renderer/src/app-shell/root-surfaces/AppNotificationCards.tsx) 负责接入，合成状态由 [AppNotificationCards.fixture.tsx](../../src/renderer/src/app-shell/root-surfaces/AppNotificationCards.fixture.tsx) 提供。

## 4. 证据

### 测试

六个目标文件的格式检查和 Oxlint 均通过。增量门禁的关联单测也通过；整组 32 项检查中 23 项通过、9 项失败。失败项是 updater 类型、layout-writer、legacy-relay-fence、recurring-timer 和 main-blocking-api ratchet、本地化覆盖与目录、React Compiler 兼容及本地化提取；诊断文件不在本次六个目标文件中。目标格式与 lint 回执见[定向检查结果](assets/2026-12-02-bottom-right-update-notices/target-checks.json)，完整门禁输出与临时索引未改动回执见[门禁输出](assets/2026-12-01-bottom-right-update-notices/scoped-gate-output.txt)和[门禁结果](assets/2026-12-01-bottom-right-update-notices/scoped-gate-result.json)。

截图夹具同时输出浅色和深色卡片图。深色首次加载有一条未附资源地址的 HTTP 404 控制台错误，浅色没有控制台错误；两种截图都成功生成，因此它们证明卡片排布和文案，不作为零页面异常或真实更新服务的证据。截图使用合成的 Claude Code `2.1.332 → 2.1.333` 与 Tavro `2.0.8` 状态，不会下载或安装更新。

### 构建

Node 26.12.1 环境下，包构建前置步骤退出码为 0。Electron Vite 转换 14,679 个模块，构建 14.05 秒；preload 校验通过，renderer boot graph 检查确认 444 个 chunk、11,392.8 KB。系统 pnpm shim 无法切换到要求的 12.18.0，本轮使用仓库本地 pnpm 12.18.0 执行目标检查，并直接运行仓库构建脚本完成构建。

### 截图

截图来自 `AppNotificationCards:simultaneousUpdates` 无头组件夹具。两种主题都显示 CLI 更新在上、Tavro 更新在下。

![深色主题的应用与 CLI 更新卡](assets/2026-12-02-bottom-right-update-notices/updates-dark.png)

![浅色主题的应用与 CLI 更新卡](assets/2026-12-02-bottom-right-update-notices/updates-light.png)

构建摘要和截图运行回执分别见[构建结果](assets/2026-12-02-bottom-right-update-notices/build-result.json)与[夹具结果](assets/2026-12-02-bottom-right-update-notices/renderer-fixture-results.json)。

## 6. 怎么自己复核

在仓库根目录可重新运行格式、lint、生产资源构建和双主题夹具。深色夹具的首轮 404 会让截图命令返回非零，即使截图文件已生成。

```sh
node .dravion/orca-toolchain/node_modules/pnpm/bin/pnpm.mjs exec oxfmt --check \
  src/renderer/src/app-shell/root-surfaces/AppNotificationCards.tsx \
  src/renderer/src/app-shell/root-surfaces/AppNotificationCards.fixture.tsx \
  src/renderer/src/components/agent-cli-update/AgentCliUpdateCard.tsx \
  src/renderer/src/components/agent-cli-update/AgentCliUpdateToast.tsx \
  src/renderer/src/components/maintenance/update-card/UpdateAvailableCardContent.tsx \
  src/renderer/src/components/maintenance/update-card/UpdateCardStateContent.tsx
node .dravion/orca-toolchain/node_modules/pnpm/bin/pnpm.mjs exec oxlint \
  src/renderer/src/app-shell/root-surfaces/AppNotificationCards.tsx \
  src/renderer/src/app-shell/root-surfaces/AppNotificationCards.fixture.tsx \
  src/renderer/src/components/agent-cli-update/AgentCliUpdateCard.tsx \
  src/renderer/src/components/agent-cli-update/AgentCliUpdateToast.tsx \
  src/renderer/src/components/maintenance/update-card/UpdateAvailableCardContent.tsx \
  src/renderer/src/components/maintenance/update-card/UpdateCardStateContent.tsx
timeout 900 node config/scripts/workspace-package-build/build-workspace-packages.mjs
TAVRO_BACKGROUND_LAUNCH=1 timeout 900 node config/scripts/desktop-build/execution/run-electron-vite-build.mjs
TAVRO_BACKGROUND_LAUNCH=1 timeout 900 \
  node .dravion/orca-toolchain/node_modules/pnpm/bin/pnpm.mjs fixtures:shot \
  app-shell/root-surfaces/AppNotificationCards:simultaneousUpdates \
  --theme both --out docs/reports/assets/2026-12-02-bottom-right-update-notices --json
node .dravion/orca-toolchain/node_modules/pnpm/bin/pnpm.mjs fixtures:shot --stop
```

## 7. 参考

- 阶段完成记录：[OT 桌面阶段](../milestones/OT-desktop.md#bottom-right-update-notices-20261201)
- 需求编号：[R97 右下角版本更新提示](../requirements.md#r97-bottom-right-update-notices-20261201)
- 呈现规范：[docs/reporting.md](../reporting.md)

当前分支为 `desktop/scheduler-visuals`。本轮未提交或推送，也未替换已安装的桌面应用。
