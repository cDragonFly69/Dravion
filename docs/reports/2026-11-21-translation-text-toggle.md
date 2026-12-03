# 翻译入口改为文字样式

日期：2026-11-21。范围：U 阶段，细化 R29／R82／R96。

## 1. 一句话结论

翻译入口已缩为小号“译”字，去掉气泡、底色和边框，开启时以陶土色文字提示。新版已安装并重新打开，浅深色和键盘操作验证通过，原有业务数据完整保留。

## 2. 做完了什么

入口使用与界面一致的字体、14px 字号，放在权限控件右侧；透明点击区域为 24×24px，悬停也不出现按钮底色。删除原气泡尖角、背景及不再使用的专用样式，开启和关闭只改变文字颜色。

一键开关、忙碌提示、提示文字与原翻译流程继续使用同一组件。保留可访问名称、开关状态和空格键操作，只有键盘定位时出现焦点轮廓。修改范围为自有 translation 组件、样式及既有窗口验收脚本，没有新增依赖。

## 4. 证据

翻译专项 155 项宿主测试与 36 项界面／草稿测试通过，桌面类型检查通过；见[专项回执](assets/2026-11-21-translation-text-toggle/targeted/verification.json)。整库 verify 检查链分四组执行，1,584 项通过、1 项既有跳过，边界、许可、架构、清理与类型检查均通过；见[整库回执](assets/2026-11-21-translation-text-toggle/repository/verification.json)。各测试进程组的硬超时为 60 秒。

开发构建的真实 Electron 窗口九组检查通过，包含翻译开关、浅深色、悬停、Tab／空格键、900×640 窄窗口及原侧栏功能；没有页面异常或真实模型调用。见[窗口回执](assets/2026-11-21-translation-text-toggle/development-ui-final/result.json)与[样式和位置读数](assets/2026-11-21-translation-text-toggle/development-ui-final/right-panel-geometry.json)。

首轮验收在切换保存后检查焦点，断言失败；已改为实际通过 Tab 定位并检查焦点，再用空格切换。没有修改产品焦点行为，原[失败诊断](assets/2026-11-21-translation-text-toggle/development-ui/failure-diagnostics.json)与[夹具清理](assets/2026-11-21-translation-text-toggle/development-ui/fixture-cleanup.json)保留。

最终签名包的真实 Electron 九组检查全部通过，见[包内窗口回执](assets/2026-11-21-translation-text-toggle/packaged-ui-final/result.json)。首轮包内界面检查通过，但退出超过脚本的5秒限制而被终止；同一包和同一脚本复验正常退出，未改动代码或放宽限制。首轮[失败记录](assets/2026-11-21-translation-text-toggle/packaged-ui/failure.json)保留，不将该次退出问题宣称为已修复。

以下为隔离夹具的实际输入框截图，账号与草稿为合成内容，说明视觉效果和交互，不代表真实模型翻译质量。

![浅色开启状态](assets/2026-11-21-translation-text-toggle/packaged-ui-final/translation-text-light-enabled.png)

![深色开启状态](assets/2026-11-21-translation-text-toggle/packaged-ui-final/translation-text-dark-enabled.png)

构建 `20261121192826` 用时152.012秒，4,094份输入前后一致，严格签名通过，见[打包回执](assets/2026-11-21-translation-text-toggle/package/build.json)。相较上一版只变更翻译组件、样式和既有验收脚本三份构建输入，见[源码比较](assets/2026-11-21-translation-text-toggle/source-change-review.json)。

已安装到 `/Applications/Dravion.app` 并重开。320条消息、139项分工及配置、知识库和附件摘要全部保持一致，数据库检查正常，主程序与原生宿主运行且没有调试参数；见[安装回执](assets/2026-11-21-translation-text-toggle/installation.json)。旧应用移入废纸篓，候选副本已移除，本轮测试进程、调试端口及临时目录清理见[交付清理](assets/2026-11-21-translation-text-toggle/delivery-cleanup.json)。

## 6. 怎么自己复核

更新安装后，打开聊天，在输入框下方权限控件右侧找到“译”字。点击开启或关闭，悬停时应只有文字而没有背景；切换浅深色查看颜色。用 Tab 定位时应看到焦点轮廓，空格可以切换。

开发者可在仓库根目录、依赖已安装的条件下运行既有专项入口；证据目录需使用尚不存在的新目录。

```sh
python3 scripts/verify-dsh-desktop.py --suite translation --evidence-dir docs/reports/assets/<新的复核目录>
```

## 7. 参考

需求见[文字入口修订](../requirements.md#translation-text-toggle-20261121)，来源见[复用登记](../source-provenance.md)，阶段记录见[U 阶段](../milestones/U-universal-desktop.md#translation-text-toggle-20261121)。源码为 apps/desktop-client/renderer/translation.tsx 与 translation.css，真实窗口脚本为 apps/desktop-client/scripts/smoke-right-panel.mjs。

工作保留在 desktop/scheduler-visuals 分支，保留其他已有改动，未提交或推送。本次只修订翻译入口外观。
