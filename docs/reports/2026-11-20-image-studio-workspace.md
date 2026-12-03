# 生图区独立主页面

生图区已从“Dravion 功能”的二级弹窗移到主内容区，并随新版 App 安装到 `/Applications/Dravion.app`。点击左侧图片图标即可进入。当前构建为 `0.1.0 / 20261120221452`，本轮页面、交互和安装验收已完成。

## 页面怎样使用

左侧是创作设置，右侧是作品与任务记录。提示词、画幅、张数和账号集中在一起，生成按钮固定在设置区底部。普通小窗口保留左右分栏，更窄的内容区自动改为可滚动单列；浅深色沿用应用主题。

![安装包中的生图区](assets/2026-11-20-image-studio-workspace/packaged/workspace-light.png)

没有图片时，可以从产品摄影、品牌插画和桌面壁纸三个描述示例开始。点击示例只填写描述；点击“开始生成”或按 Cmd/Ctrl + Enter 才提交。右侧可筛选全部、进行中和已完成的记录，历史描述可以复用后再修改。

切到聊天后再回来，描述、画幅、张数和账号选择保留。草稿保留范围是当前应用窗口生命周期，未新增跨重启草稿存储。离开页面会暂停列表轮询，返回后重新读取宿主进度。

![小窗口与 125% 缩放](assets/2026-11-20-image-studio-workspace/packaged/workspace-small-1.25.png)

## 根因与实现

旧版把生图区挂在公共功能对话框里，空间先被弹窗边距与内层导航占用，再分给输入区和图片。新版通过 OpenMausBot 现有 `activeView` 切换主内容，原弹窗挂载已删除，侧栏选中状态使用同一份主导航状态。

页面重构位于 `apps/desktop-client/renderer/image-studio.tsx` 和 `image-studio.css`。图片揭示、预览与下载继续复用既有组件和宿主路径，多账号选择、额度判定、幂等提交、停止和未知结果恢复沿用原实现。[源码差异](assets/2026-11-20-image-studio-workspace/source-changes.diff)也包含共享文件中同期账号菜单的改动，本轮保留了这些工作。

实际读取 Adobe Firefly 官方公开页面，参考其描述输入、示例与结果浏览；没有复制网站图片或源码。来源及未成功读取的候选页面均记录在[设计参考](assets/2026-11-20-image-studio-workspace/design-references.json)。

## 验证结果

账号、生图与相关宿主回归共 198 项通过；更新后的组件及导航测试共 8 项通过，合计 206 项。覆盖显式选账号、重复提交保护、读取失败恢复、下载错误、主页面切换、草稿保留和筛选。每组测试受 60 秒硬超时约束，桌面类型检查通过，见[专项回执](assets/2026-11-20-image-studio-workspace/tests/verification.json)和[最终界面测试](assets/2026-11-20-image-studio-workspace/ui-tests.json)。

整仓 `npm run verify` 对应检查通过，1,563 项测试通过、1 项既有跳过；边界、许可和类型检查也通过，见[整仓回执](assets/2026-11-20-image-studio-workspace/repository/verification.json)。

[真实浏览器流程](assets/2026-11-20-image-studio-workspace/browser-final/checks.json)完成六组检查：主页面入口与草稿，记录筛选与描述复用，合成额度耗尽后换号，图片解码／预览／下载，浅深色与窄窗口，快捷键提交／离页暂停轮询／返回停止。图片来自离线协议夹具，未调用真实模型。

[已安装 App 验收](assets/2026-11-20-image-studio-workspace/packaged/result.json)确认页面位于主内容区且没有模态遮罩。原生 900×640 窗口在 100% 与 125% 缩放下，生成按钮均在可见边界内，没有横向溢出或前端异常。截图通过 Electron 原生截图接口获取，避免浏览器截图在缩放时截掉右下角。

## 安装与清理

本轮复用同一工作区生成的[共同签名包](assets/2026-11-20-claude-interaction-colors/package/build.json)，4,081 个输入在构建前后一致。生图区最终代码已包含在这个包中。[独立安装核对](assets/2026-11-20-image-studio-workspace/installed-verification.json)确认已安装文件与验收包一致，产品源码仍与构建输入一致。

[安装回执](assets/2026-11-20-claude-interaction-colors/installation.json)确认原消息、配置、任务、知识和产物保持，旧 App 移入废纸篓，额外候选副本删除。构建后只有账号菜单的验收辅助脚本增加等待动画，未进入产品；精确摘要在独立核对记录中。

本轮浏览器、隔离 App、数据夹具和临时备份已清理，永久截图与报告保留，见[进程清理](assets/2026-11-20-image-studio-workspace/packaged/cleanup.json)及[本轮清理记录](assets/2026-11-20-image-studio-workspace/cleanup.json)。没有提交或推送代码。

## 验收边界与复现

本轮交付是页面重构，没有重新验证真实 Free 账号的生图资格、实际额度或模型画质，也没有运行 Windows/Linux 实机测试。浏览器回执和截图分别标明离线夹具与隔离预览，不把它们视为真实生成质量证明。

在仓库根目录可复现组件与导航测试，以及已安装 Mac App 的隔离界面验收：

```sh
node node_modules/vitest/vitest.mjs run --config apps/desktop-client/renderer/image-studio.vitest.config.ts
node docs/reports/assets/2026-11-20-image-studio-workspace/verify-packaged-workspace.mjs /Applications/Dravion.app apps/desktop-client/.build/image-studio-recheck
```

需求与阶段记录分别见[需求](../requirements.md#image-studio-workspace-requirements-20261120)和[U 阶段完成记录](../milestones/U-universal-desktop.md#image-studio-workspace-20261120)。
