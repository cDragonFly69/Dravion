# 使用量弹窗尺寸调整

日期：2026-12-03。范围：R97 使用量弹窗。

## 一句话结论

使用量弹窗已加宽、加高，大屏幕下图表和明细拥有更多空间，小窗口仍保留边距。源码、前端构建及明暗主题渲染验证已完成，系统安装版尚未更新。

## 做完了什么

弹窗宽度上限从 960px 增至 1280px，高度上限从 736px 增至 896px。窗口不够大时自动收缩，两侧至少留 16px、上下至少留 28px；内容滚动时，筛选栏和关闭按钮保持可见。

沿用现有 Dialog、图表与明细组件，产品源码只修改一行尺寸类名。没有新增依赖或另建界面。

## 没做完什么

整仓增量门禁未能运行检查项：命令在 `git merge-base origin/main HEAD` 处退出，当前分支与远端基线无法求共同祖先。本轮以目标文件格式、lint、renderer 构建和真实组件渲染提供验证，不能据此宣称整仓门禁通过。

本轮交付源码与前端构建，尚未重新打包或替换系统安装版。当前已打开的安装版需更新到包含本次修改的应用包后才会显示新尺寸。

## 证据

以下截图来自真实产品组件的无头浏览器渲染，使用仓库已有合成用量数据。它们证明布局及交互，不代表用户实际账单，也不代表安装版已更新。

![大屏深色弹窗](assets/2026-12-03-usage-modal-size/usage-1920-dark.png)

![较小窗口下的边距](assets/2026-12-03-usage-modal-size/usage-1024-dark.png)

两种主题均通过以下四组视口检查；正文没有横向溢出，关闭按钮始终位于窗口内。[浅色截图](assets/2026-12-03-usage-modal-size/usage-1920-light.png)及[完整尺寸回执](assets/2026-12-03-usage-modal-size/layout-results.json)可复核。

| 窗口尺寸（px） | 弹窗尺寸（px） |
| -------------- | -------------- |
| 1920 × 989     | 1280 × 896     |
| 1440 × 900     | 1280 × 844     |
| 1024 × 768     | 992 × 712      |
| 768 × 720      | 736 × 664      |

目标文件格式与 lint 通过，renderer 构建成功并通过启动图检查。另有六项交互检查通过，最终浏览器页面错误和失败资源请求均为零。[命令与结果](assets/2026-12-03-usage-modal-size/verification.json)保留工具版本、门禁失败及构建摘要。

本次独立浏览器和夹具服务器已关闭，验证端口不再监听。[清理回执](assets/2026-12-03-usage-modal-size/cleanup.json)已保存。

首次标准夹具截图报告一次资源 404；最终独立验证没有失败资源。首次布局脚本在尺寸过渡途中采样，修正等待条件后通过。[原始失败回执](assets/2026-12-03-usage-modal-size/layout-first-attempt.json)与[失败输出](assets/2026-12-03-usage-modal-size/layout-first-attempt.txt)均保留。

## 怎么自己复核

前置条件为已安装项目依赖、Node 24、pnpm 12.18.0 与本机 Chrome。以下命令在仓库根执行，启动独立无头浏览器，不使用个人浏览器会话；由脚本启动的夹具服务会在结束时关闭。

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
TAVRO_BACKGROUND_LAUNCH=1 timeout 180 node docs/reports/assets/2026-12-03-usage-modal-size/verify-layout.mjs
```

脚本复用现有合成夹具，并重新保存尺寸回执和四张截图。生成截图的日期坐标随运行日期变化；宽高与边距断言固定。

## 参考

需求与完成记录分别见 [R97](../requirements.md#r97-usage-modal-size-20261203)和 [OT](../milestones/OT-desktop.md#usage-modal-size-20261203)。源码为 `src/renderer/src/components/stats/t3-code/T3UsageModal.tsx`；[本轮差异](assets/2026-12-03-usage-modal-size/source-changes.diff)仅包含本次尺寸调整。

保留原有 `desktop/scheduler-visuals` 分支与工作区改动，未提交或推送。
