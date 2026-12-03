# 模型菜单品牌图标恢复原色

## 当前状态

模型选择菜单已恢复品牌图标原色，黑白主题保持原样。已随统一版本 20261123220807 安装并重开，包内复验通过。

## 改动内容

用户明确问题发生在“选择模型的时候”。菜单中的 Claude、DeepSeek、WorkBuddy、豆包复用已有素材原色，Codex 保留现有黑白标志，浅深色菜单的背景、文字、选中态继续使用黑白主题。

根因位于 `apps/desktop-client/renderer/model-sources.css`：品牌 SVG 和 path 被统一指定为 `currentColor`，图片被强制使用 `grayscale(1)`。删除这两处覆盖即可，保留图片等比显示；无需新增素材、替换图标组件或改动全局主题。

## 验证证据

最终验证在真实 Chromium 中运行修改后独立构建的应用与隔离 WorkspaceRuntime，未使用临时样式覆盖。[浏览器结果](assets/2026-11-23-model-brand-colors/browser/checks.json)标记 `preview:false`；[命令回执](assets/2026-11-23-model-brand-colors/browser-final.json)记录六组检查通过，耗时 3.418 秒。这证明独立构建中的显示和交互，正式安装包另有下述包内复验及统一安装回执。

浅深色分别核对五个品牌的实际填充色或图片滤镜、图片加载、鼠标及方向键切换、Home、Esc 退出与焦点恢复、760×640 无溢出。没有真实模型调用、外网请求或页面异常；[清理记录](assets/2026-11-23-model-brand-colors/browser/cleanup.json)确认浏览器、临时宿主和数据目录均已清理。

模型专项 109 项通过，桌面类型检查和独立 UI 构建通过；根 `npm run verify` 为 1,772 项通过、10 项既有跳过。分别保留[模型专项](assets/2026-11-23-model-brand-colors/targeted.json)、[类型检查](assets/2026-11-23-model-brand-colors/typecheck.json)、[构建](assets/2026-11-23-model-brand-colors/build.json)与[整库验证](assets/2026-11-23-model-brand-colors/verify.json)。所有检查均使用现有 60 秒进程组硬超时脚本。

![浅色模型菜单](assets/2026-11-23-model-brand-colors/browser/daylight-menu.png)

![深色模型菜单](assets/2026-11-23-model-brand-colors/browser/midnight-menu.png)

前期仅在浏览器内临时去色的[预览结果](assets/2026-11-23-model-brand-colors/preview/checks.json)独立保留。预览脚本初次遇到回调序列化、SVG 容器取色和助手详情遮挡问题，已修正测试前置状态；历史失败回执与 diagnostics 保留，不作为交付通过证据。

## 安装结果

正式应用为 `/Applications/Dravion.app`，build `20261123220807`。275 个 renderer 文件逐项与 ASAR 校验一致，包内品牌色 6 组通过；[包来源](assets/2026-11-23-model-brand-colors/packaged/source-proof.json)、[包内复验](assets/2026-11-23-model-brand-colors/packaged/packaged-colors.json)和[统一安装回执](assets/2026-11-23-translation-toggle-state/installation.json)均已保留，安装包与验收包一致，原消息与资料保持。统一协调聊天为 `01a207ba-4a41-7aa1-85ed-d9e599a1991f`，本聊天未独立打包安装。

[交接文件](assets/2026-11-23-model-brand-colors/handoff.json)保存精确源码摘要、检查结果和清理记录。[审查补丁](assets/2026-11-23-model-brand-colors/proposed.patch)与实际修改逐字一致，其他模型组件、额度图标和主导航不在本次改动内。

## 复核方式

复核需要仓库依赖和 Chrome。以下命令生成独立 renderer，并在临时工作区检查实际构建中的图标，结束时自动清理浏览器、宿主和数据目录。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run build:ui -w @dravion/desktop-client -- --outDir ../../.build/model-brand-colors/renderer
DRAVION_SMOKE_RENDERER=.build/model-brand-colors/renderer \
  node --import tsx docs/reports/assets/2026-11-23-model-brand-colors/smoke.ts
```

## 参考

本项细化 R29／R82，并修正黑白主题下模型品牌素材被误去色的问题。现有素材来源已登记，不新增外部代码或授权依赖。

- [模型三列浮层报告](2026-11-23-model-picker-columns.md)
- [黑白主题报告](2026-11-23-account-quota-monochrome.md)
- [需求记录](../requirements.md#model-brand-colors-20261123)
- [U 阶段记录](../milestones/U-universal-desktop.md#model-brand-colors-20261123)
