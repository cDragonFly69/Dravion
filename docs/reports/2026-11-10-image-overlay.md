# 项目状态精简与图片悬浮预览

日期：2026-11-10。对应 R65／R66／R70、ADR-057。

## 1. 一句话结论

项目状态的大标题已去掉，图片改为窗口上层的居中预览；浅深色窗口已验收，新版已安装并正常启动。

## 2. 做完了什么

项目状态内容区不再重复显示任务大标题、项目路径和任务总数。顶部保留紧凑任务菜单、返回会话按钮，状态统计、执行图谱和原任务控制继续可用。

点击会话图片会打开带遮罩的居中悬浮层，覆盖侧栏与内容区，不再占用右栏或改变底层会话宽度。查看本地图片也保持当前页面；图片打开时不关闭底层网页。

图片沿用现有缩放、适应窗口、上一张／下一张和外部打开能力，可以用 Esc、关闭按钮或点击背景退出。背景在预览期间不可操作，关闭后保留原会话及草稿。

实现仍由同一个产物选择状态决定展示位置，没有第二份图片列表或选中索引。图表、差异和网页继续使用原侧栏。首次原生验收发现浮层出现蓝色焦点外框，已关闭该焦点视觉效果，保留键盘焦点与快捷键。

## 3. 验证范围

本轮自动验证为原生相关套件及完整仓库验证，没有重跑原生全量，也没有发送真实模型消息。界面验收使用隔离应用和生成的样例图片；正式应用仅用于更新和数据保留核对。

本次需求已交付，没有需要用户补充的事项。多图左右键和边界、缩放、三种关闭方式、草稿保留、私聊详情保留均有实际操作证据；没有另外验收实时网页、外部预览应用或复杂多层弹窗。

构建存在既有 Swift 警告和 CoreSimulator 版本警告，不记为零警告。临时构建日志、QA 数据及回退包保存在本机临时目录，交付证据另存到仓库。

## 4. 证据

浅色窗口为 1240 × 820，深色窗口为 1020 × 700。图片覆盖整个窗口内容，项目状态不再重复大标题，顶部任务菜单在小窗口下仍可打开。

![浅色图片悬浮预览](assets/2026-11-10-image-overlay/light-image-overlay.png)

![精简后的项目状态](assets/2026-11-10-image-overlay/light-project-status.png)

深色效果见 [图片预览](assets/2026-11-10-image-overlay/dark-image-overlay.png) 与 [项目状态](assets/2026-11-10-image-overlay/dark-project-status.png)。缩放后的实际画面见 [125% 预览](assets/2026-11-10-image-overlay/light-image-zoom.png)，图表保持侧栏的回归证据见 [图表侧栏](assets/2026-11-10-image-overlay/light-diagram-sidebar.png)。

左右键切到第二张、Esc 后草稿保留、点击遮罩不触发底层导航、关闭后私聊详情保留分别见 [切图](assets/2026-11-10-image-overlay/light-next-image.ax.txt)、[草稿](assets/2026-11-10-image-overlay/light-escape-draft.ax.txt)、[背景关闭](assets/2026-11-10-image-overlay/light-background-close.ax.txt) 和 [详情恢复](assets/2026-11-10-image-overlay/light-private-details-restored.ax.txt)。这些是实际窗口的辅助功能状态，不是离屏渲染。

首次浮层焦点外框保留在 [修正前截图](assets/2026-11-10-image-overlay/first-focus-ring.png)。任务菜单首次通过辅助功能点击时工具超时，结束该隔离实例后，用真实坐标点击复核成功，见 [菜单内容](assets/2026-11-10-image-overlay/dark-task-menu.ax.txt)。所有 QA 进程已结束，没有启动调试浏览器；详情见 [验证记录](assets/2026-11-10-image-overlay/validation.md) 和 [清理记录](assets/2026-11-10-image-overlay/qa-cleanup.json)。

最终原生定向共 37 项通过，用时 7.196 秒，覆盖图片展示状态、导航、会话选择、草稿、终端与过程呈现。根 npm run verify 完整通过，29 个文件共 242 项测试，用时 22.857 秒，边界、许可和类型检查也通过。测试进程组硬限为 60 秒。

原始结果见 [定向测试](assets/2026-11-10-image-overlay/targeted-output.txt)、[定向摘要](assets/2026-11-10-image-overlay/targeted-result.json)、[仓库验证](assets/2026-11-10-image-overlay/repository-output.txt) 与 [仓库摘要](assets/2026-11-10-image-overlay/repository-result.json)。

最终 Release 打包耗时 211.106 秒，版本 1.1.0／20261110085730，严格深度验签通过。主程序 SHA-256 为 `9f9b5e76e3fa385fc8cffb4f43f75e9d1f2f3912bcce44f6d1abd78de0c8e8e2`。817 个登记输入从构建到安装全部一致，QA 与发行包的 38 个文件内 Mach-O 节相同，见 [构建结果](assets/2026-11-10-image-overlay/bundle-result.json)、[输入核对](assets/2026-11-10-image-overlay/build-input-check.json) 和 [节摘要](assets/2026-11-10-image-overlay/qa-section-sha256.json)。

正式应用从 20261110005526 更新到 20261110085730，旧包保留作本机回退。158 条消息、44 项委派、29 项任务、7 位员工和 6 个连接保持，消息、任务、委派完整对象及设置和连接逐字段摘要一致。安装器没有写用户数据目录，见 [安装记录](assets/2026-11-10-image-overlay/installation.json) 和 [启动核对](assets/2026-11-10-image-overlay/installed-ui-check.json)。

截图已逐张解码检查，按原始像素保存为 PNG，见 [图像清单](assets/2026-11-10-image-overlay/image-manifest.json)。本轮源码差异见 [patch](assets/2026-11-10-image-overlay/source-changes.patch)，基于任务开始时的文件副本，不包含其他既有改动。临时日志和回退包位于 `/tmp/dravion-image-overlay-20261110/`，随系统清理。

## 6. 怎么自己复核

打开 Dravion 的一个项目会话，点击“项目状态”，检查内容区从状态统计和执行内容开始，任务切换位于顶部小菜单。

点击会话中的图片，检查预览居中覆盖当前窗口。放大或切图后用 Esc 关闭，也可点击关闭按钮或遮罩背景，确认回到原会话且未发送草稿仍在。

开发复核需要本机 Xcode、SwiftPM 和 Node 依赖已准备完成。从仓库根目录执行以下命令，构建完成后再运行定向测试。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-10-image-overlay/check.py build
python3 docs/reports/assets/2026-11-10-image-overlay/check.py targeted
python3 docs/reports/assets/2026-11-10-image-overlay/check.py repository
codesign --verify --deep --strict /Applications/Dravion.app
```

## 7. 参考

需求和展示规则见 [requirements](../requirements.md)、[ADR-057](../decisions.md) 与 [桌面开发约定](../../platforms/desktop/AGENTS.md)。完成记录见 [D](../milestones/D-desktop-client.md) 和 [FE](../milestones/E-frontend-integration.md)，内部组件复用登记于 [source-provenance](../source-provenance.md)。

核心改动位于 `platforms/desktop/Sources/Relay/RelayOverlay.swift`、`RelayArtifactPreview.swift`、`RelayRootView.swift` 与 `WorkforceUI/WorkbenchSessions.swift`。保留原分支和已有工作区改动，没有提交、推送或新建工作树。
