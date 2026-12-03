# 豆包与 Claude 官方头像优化

日期：2026-11-20。范围：R82，通用桌面员工默认头像与头像选择器。

## 1. 当前结果

豆包已接入官方短发女孩头像，Claude 已换成居中的官方正面 Clawd。源码、组件预览和最终安装包内的头像操作均已通过验收，新版已替换本机应用并重新打开。

## 2. 做完了什么

豆包此前没有品牌编号和连接映射，员工因此显示通用头像。现在 `doubao-app` 连接及可识别的豆包模型会使用官方形象；头像选择器也可以直接选择“豆包”，保存后重新打开仍生效。

Claude 此前截取自官方烹饪场景，抬起的长手臂让主体在小头像里显得偏左。新版复用官方 CLI 的正面待机字形，保留像素轮廓和颜色，调整为正方形居中画布，并适当放大显示比例。

上传图片和用户明确选择的头像继续优先。未自定义的既有员工通过原投影自动更新，无需迁移或重写用户配置。工作光环、招呼动作及减少动态效果继续使用原实现。

![Claude 与豆包新版头像](assets/2026-11-20-provider-avatar-refresh/claude-doubao.png)

## 3. 验证与证据

[专项记录](assets/2026-11-20-provider-avatar-refresh/targeted-verification.json)覆盖 373 项头像渲染、偏好优先级、投影和服务端测试，桌面类型检查通过。测试进程均受 60 秒硬上限约束。[整库校验](assets/2026-11-20-provider-avatar-refresh/repository/verification.json)完成 `npm run verify` 对应的检查和四组测试，1,555 项通过、1 项既有跳过。

[浏览器检查](assets/2026-11-20-provider-avatar-refresh/preview/provider-preview-checks.json)直接渲染正式 React 组件，覆盖浅深色、16–112 像素、真实工作状态、招呼动作、失焦及离屏暂停、减少动态效果；七组检查通过。它证明组件显示与动作，不代表真实模型执行。

![不同尺寸与浅深色外观](assets/2026-11-20-provider-avatar-refresh/avatar-lineup.png)

首次包内头像预验已通过保存、重载、浅深色和窄窗口操作；但打包期间同一工作区另一任务修改了源码，所以该候选包被[来源校验拒绝](assets/2026-11-20-provider-avatar-refresh/package/rejection.json)，没有安装。该次[包内预验](assets/2026-11-20-provider-avatar-refresh/packaged-preflight/result.json)只作中间记录，不能代替最终安装验收。

最终复用同一工作区项目功能任务生成的签名安装包 `0.1.0 / 20261120212244`，避免相互覆盖。[共同构建记录](assets/2026-11-20-project-workspace/package/build.json)确认 4,076 个输入构建前后一致；[头像核对](assets/2026-11-20-provider-avatar-refresh/shared-build-verification.json)确认本轮 14 个代码、脚本与素材输入全部原样入包，ASAR SHA-256 为 `9df9769b24649bb16bca78abe2505c38d527181ff96c484705f6390ad7326291`。共同源码的[最终整库校验](assets/2026-11-20-project-workspace/verify.json)通过，口径为 1,554 项通过、10 项跳过。

[最终包内头像验收](assets/2026-11-20-provider-avatar-refresh/packaged-final/result.json)的九项检查全部通过：豆包与 Claude 保存并重载、十二款既有角色兼容、800 像素窄窗口可点击、工作动作结束、减少动态效果及无前端异常。验收使用隔离合成数据，未向真实模型发送请求；[清理记录](assets/2026-11-20-provider-avatar-refresh/packaged-final/fixture-cleanup.json)确认测试进程正常退出、夹具已删除。

![最终安装包中的头像选择器](assets/2026-11-20-provider-avatar-refresh/packaged-final/electron-official-avatar-picker-light.png)

![最终安装包中的深色头像选择器](assets/2026-11-20-provider-avatar-refresh/packaged-final/electron-official-avatar-picker-dark.png)

## 4. 安装与清理

共同包已经安装到 `/Applications/Dravion.app`，构建号为 `20261120212244`。[独立安装核对](assets/2026-11-20-provider-avatar-refresh/installed-verification.json)确认已安装 ASAR 与最终验收包相同，主进程与原生宿主运行且没有调试参数，本轮所有头像输入仍匹配。

[安装记录](assets/2026-11-20-project-workspace/installation.json)确认消息、配置、任务、知识、产物与数据库状态摘要全部保留。旧构建 `20261120204101` 已移入废纸篓，新版额外候选副本已删除；没有清空废纸篓。构建后另外两份验收脚本的修改由安装器逐文件记录，产品代码与头像资源没有变化。

本轮被拒绝的候选包、临时预览和备份已经[清理](assets/2026-11-20-provider-avatar-refresh/cleanup.json)，永久截图、日志和来源记录保留。所有本轮隔离浏览器、Electron 窗口、夹具与调试进程均已退出；未关闭用户日常浏览器。

## 5. 素材来源

豆包来自本机已签名 Doubao 2.36.8 的公开 `app.icns`，只转换格式、裁掉系统外侧透明留白并缩放。Claude 来自官方 CLI 2.1.319 的默认方块字形，按终端字格转成 SVG；未引入运行时代码。原素材、处理规则、许可与 SHA-256 见[素材说明](../../assets/brand/providers/NOTICE.md)、[来源记录](assets/2026-11-20-provider-avatar-refresh/asset-origin.json)及[摘要清单](../../assets/brand/providers/source-manifest.json)。

本轮没有读取豆包用户数据或凭据，没有调用真实模型，也没有更改连接、登录或调度行为。此次没有新增 Windows/Linux 实机证据。

## 6. 自行复核

在新版 Dravion 中查看 Claude 与豆包员工，或点击员工头像进入“编辑头像”，选择“Claude”或“豆包”。关闭再打开头像设置，应保留选中项；切换应用浅深色后应完整显示。

开发复核需在仓库根目录安装既有依赖，且已安装 Chrome。以下命令生成正式组件预览并完成浏览器检查，检查结束自动关闭本次浏览器。

```sh
node apps/desktop-client/scripts/preview-avatars.mjs --output .build/provider-review
node apps/desktop-client/scripts/verify-provider-avatars.mjs --preview apps/desktop-client/.build/provider-review --output apps/desktop-client/.build/provider-review-checks
```

## 7. 参考

需求见 [R82](../requirements.md)，阶段验收见 [U 阶段](../milestones/U-universal-desktop.md)，源码复用见[来源登记](../source-provenance.md)。本轮改动留在原分支 `desktop/scheduler-visuals`，未提交或推送；未覆盖工作区既有改动。
