# 消息预览书签与自适应刻度

2026 年 11 月 23 日，按用户补充截图细化消息导航，关联 R29／R82／R96。

## 当前状态

预览卡右上角持续显示对应消息的书签按钮。导航条平时保持短刻度，按每轮提问与回复长度伸缩，悬停和键盘聚焦时展开。代码、聊天回归和正式包页面检查通过，已随统一包安装并重新打开 Dravion。

## 界面调整

书签按钮固定在卡片右上角，点击区域扩大到 28 × 28 像素，使用次级文字色提高可见度。预览正文为按钮预留位置，回复可以使用整行宽度，短内容卡片自然收缩。原图用作布局参考。[用户截图](assets/2026-11-23-message-navigation-refinement/user-reference.png)

刻度宽度按清洗后的整轮可见文本计算，包含提问及后续文字回复。内部通知与过程条目继续沿原过滤规则处理。长度计算发生在预览截断之前，因此较长回复仍能对应较长刻度。

本轮采用 6–14 像素的常态刻度范围，悬停或聚焦增加 6 像素。卡片自然宽度为 160–320 像素，并限制在窗口内至少 8 像素的位置。具体尺寸属于本轮实施判断。书签和当前轮通过颜色区分，指针移开后恢复内容决定的短刻度。

键盘选择刻度后，列表滚动可能让另一条刻度经过静止鼠标。现在此类悬停事件会保留键盘选择，主动移动鼠标仍能切换预览。卡片按实际尺寸限位，修复原先以 280 像素计算、实际宽 320 像素的边缘误差。

## 验证范围

本轮在 macOS Chrome 真实页面、隔离宿主和数据库中验证，125 轮私聊及一轮群聊均由合成执行器生成，真实模型调用为零。原有历史页外定位、刷新后书签、取消、草稿、会话隔离、减少动态与键盘保存均已回归。

Windows 的实机显示未在本轮验收。本机安装身份与本轮两份生产源码摘要已核对通过。

## 证据

导航组件 16 项通过，聊天回归 24 文件、423 项通过。整库验证 134 文件、1,763 项通过，3 文件与 10 项跳过。桌面类型检查与 UI 构建通过。[组件回执](assets/2026-11-23-message-navigation-refinement/refinement-ui-2.json)、[聊天回归](assets/2026-11-23-message-navigation-refinement/refinement-chat-final.json)、[整库验证](assets/2026-11-23-message-navigation-refinement/repository-final.json)、[类型检查](assets/2026-11-23-message-navigation-refinement/refinement-types.json)和[UI 构建](assets/2026-11-23-message-navigation-refinement/refinement-build-2.json)

浏览器 8 组检查通过，用时 14.739 秒。短、中、长回复的默认刻度实测约为 6.14、9.19、14 像素，短长卡片为 160 与 320 像素。四组浅深色和窗口尺寸均检查真实主题、按钮常显、右上位置与点击命中，页面异常为零。[浏览器回执](assets/2026-11-23-message-navigation-refinement/browser-final.json)和[详细几何与交互](assets/2026-11-23-message-navigation-refinement/browser-final/checks.json)

统一包 0.1.0／20261123200757 已通过严格签名和本轮两份生产源码摘要核对。包内提取页面重复完成 8 组操作，用时 13.059 秒，真实模型调用零。ASAR SHA-256 为 `ded591633e27b684790433506c5dcba67660e288207b626658433f5a6aed34a8`。[候选包核对](assets/2026-11-23-message-navigation-refinement/candidate-proof.json)、[包内页面回执](assets/2026-11-23-message-navigation-refinement/packaged-browser.json)和[包内检查](assets/2026-11-23-message-navigation-refinement/packaged-browser/checks.json)

2026 年 11 月 23 日 20 时 17 分（Asia/Shanghai）统一版本安装并重开，4,175 份构建输入前后一致，签名和应用身份再次核对通过。362 条消息、161 项分工及配置、知识、附件摘要在安装前后一致，数据库 quick_check 为 ok，主进程和原生宿主正常运行。[构建回执](assets/2026-11-23-message-navigation-refinement/delivery/build.json)、[安装回执](assets/2026-11-23-message-navigation-refinement/delivery/installation.json)和[正式安装版独立核对](assets/2026-11-23-message-navigation-refinement/installed-proof.json)

安装前额度验收脚本修正了只读目录查询与活动心跳的网络分类，变化文件与摘要列在安装回执中。产品源码和受测候选包身份一致。本轮按已授权的跨聊天协调统一安装，相关消息发送成功。

以下截图来自正式包提取页面和隔离数据，分别展示短内容预览与窄窗口深色效果。

![短内容预览](assets/2026-11-23-message-navigation-refinement/packaged-browser/navigation-short-preview.png)

![深色窄窗口书签按钮](assets/2026-11-23-message-navigation-refinement/packaged-browser/navigation-dark-800.png)

初轮浏览器检查暴露键盘选择被悬停覆盖的问题，失败记录保留。最终检查确认 Enter 添加、Space 取消的消息 ID 与键盘选中一致，Esc 返回原刻度。主题脚本改为切换系统偏好后重新加载，并核对真实主题，避免把旧主题截图标成新主题。[初轮失败](assets/2026-11-23-message-navigation-refinement/browser/failure.json)

中途整库检查发现并行源码新增使架构清单过期，按已有命令更新后通过。所有本轮浏览器、临时宿主及隔离工作区已关闭和清理。[源码页面清理](assets/2026-11-23-message-navigation-refinement/browser-final/cleanup.json)和[包内页面清理](assets/2026-11-23-message-navigation-refinement/packaged-browser/cleanup.json)

## 自行复核

在依赖已安装且具备 Chrome 的 macOS 环境，进入仓库根目录执行以下命令。浏览器脚本负责结束时清理本次启动的资源。

```sh
node node_modules/vitest/vitest.mjs run --config apps/desktop-client/renderer/chat-notices.vitest.config.ts
npm run build:ui -w @dravion/desktop-client -- --outDir .build/message-navigation-refinement/renderer
DRAVION_SMOKE_RENDERER=apps/desktop-client/.build/message-navigation-refinement/renderer DRAVION_SMOKE_OUTPUT=docs/reports/assets/2026-11-23-message-navigation-refinement/recheck node --import tsx apps/desktop-client/scripts/smoke-message-navigation.ts
```

## 实现与追溯

改动集中在原导航组件和样式，复用原消息清洗、书签持久化和历史定位流程。检查脚本补充不同长度夹具、真实主题检查和键盘归属记录。当前源码摘要与修改前差异可复核。[源码摘要](assets/2026-11-23-message-navigation-refinement/source-review.json)和[本轮差异](assets/2026-11-23-message-navigation-refinement/task-changes.diff)

需求、原功能与阶段记录互相链接。[需求条目](../requirements.md#message-navigation-20261123)、[原导航报告](2026-11-23-message-navigation.md)、[阶段记录](../milestones/U-universal-desktop.md#message-navigation-refinement-20261123)和[来源登记](../source-provenance.md#message-navigation-20261123)
