# 输入框的设备、工作区与书签入口

日期：2026-11-25。范围：U 阶段，细化 R29／R82／R96。

## 一句话结论

输入框的设备与工作区入口已按参考图移到下方，书签为空时自动隐藏。客户端已安装更新，正式窗口的设备菜单和键盘关闭已确认可用。

## 做完了什么

按参考图将设备和工作文件夹移到输入框外下方，入口高 24px，与输入框间距 5px，默认透明、无边框。点击“本地 Mac”向上打开设备菜单，说明当前运行位置，并提供原有“电脑与文件”入口。目录继续通过系统选择器保存到对应会话。

没有书签时隐藏“只看书签”按钮；添加书签后显示，原有书签继续保留。筛选中取消最后一个书签会恢复全部消息刻度，焦点回到可用刻度，关闭旧预览并保留输入草稿。

翻译入口继续留在输入框内，保持透明、无外框。模型与供应商沿用单入口，原思考等级滑条保留。设备菜单只显示实际支持的本机，没有加入截图中的远程设备或 SSH 功能。

## 证据

专项测试通过：目录宿主 36 项、输入区界面 12 项、会话界面 659 项，类型检查通过。覆盖取消选择、保存失败、会话切换、迟到回执、冻结任务目录、设备菜单、书签显隐与键盘焦点；见[专项回执](assets/2026-11-25-composer-environment/targeted/verification.json)。

最终 `npm run verify` 在 36.821 秒通过，148 个文件／1,928 项测试通过，1 个文件／1 项跳过；边界、许可、架构与类型检查均通过。见[整仓回执](assets/2026-11-25-composer-environment/final-repository/verification.json)，后端验证进程组保留 60 秒硬超时。

真实浏览器运行原消息导航完整流程，12 组检查通过，127 次回复全部来自隔离样例。添加、刷新、筛选、取消最后书签、历史分页、键盘定位及群聊隔离均通过；见[导航结果](assets/2026-11-25-composer-environment/navigation/browser/checks.json)和[清理记录](assets/2026-11-25-composer-environment/navigation/browser/cleanup.json)。

开发窗口验收通过，设备菜单在浅色、深色及 760px 窄窗口均向上展开，Escape 返回触发按钮；目录入口和输入控件不被裁切，草稿保持。几何测量也确认透明底色、0px 边框和 5px 间距；见[窗口回执](assets/2026-11-25-composer-environment/development-window-stable/result.json)。

最终签名包的四组验收覆盖工作环境、工作区、模型与等级控件、长任务，结果见[包内验收回执](assets/2026-11-25-composer-environment/package-gates.json)。以下截图来自该包的隔离窗口，不包含真实账号与会话数据。

![深色输入框下方的设备和工作区](assets/2026-11-25-composer-environment/packaged-environment/composer-environment-dark.png)

![浅色设备菜单](assets/2026-11-25-composer-environment/packaged-environment/device-menu-light.png)

![窄窗口设备菜单](assets/2026-11-25-composer-environment/packaged-environment/device-menu-phone-dark.png)

正式客户端版本为 `0.1.0 / 20261125184050`，4,259 个输入在构建前后保持一致。安装前后 388 条消息、174 项分工、配置、知识及附件摘要一致；正式窗口设备菜单可打开，Escape 关闭并恢复焦点。见[构建回执](assets/2026-11-25-composer-environment/package/build.json)、[安装记录](assets/2026-11-25-composer-environment/installation.json)、[正式窗口观察](assets/2026-11-25-composer-environment/installed-observation.json)和[独立交付复核](assets/2026-11-25-composer-environment/delivery-review.json)。

首次安装因另一个任务刚更新正式客户端而在暂存前停止。逐项核对两包的全部构建输入完全一致，前端归档也一致；确认包含那次背景修复后，保留原构建回执，用核实后的当前版本作为安装基线重新执行原安装器。见[并行安装核对](assets/2026-11-25-composer-environment/concurrent-installation-review.json)。旧应用保留在废纸篓，候选额外副本已清理。

本轮修改 10 个实现与验证输入；共享工作区另有一项过程区样式改动，按原状保留并纳入最终构建，[差异清单](assets/2026-11-25-composer-environment/source-changes.json)分别标注。早期窗口验收的旧选择器、旧翻译外框断言、装饰层溢出测量及构建被改写的问题均保留[失败记录](assets/2026-11-25-composer-environment/development-attempts.json)；最终验收重新绑定稳定产物，没有把失败记为通过。测试窗口、临时数据、子进程和端口的[清理核对](assets/2026-11-25-composer-environment/cleanup-verification.json)单独留存。

## 用户怎么自己复核

打开聊天，在输入框下方点击“本地 Mac”，确认菜单向上展开，按 Escape 返回原按钮。点击旁边文件夹可选择当前会话目录；取消选择应保留原目录。

悬停右侧消息刻度，在预览中添加书签，确认筛选入口出现。进入“只看书签”，取消最后一个书签，应回到全部刻度且入口隐藏，输入框中的草稿不变。

复跑需要在 macOS 上使用本仓已安装的依赖与 Xcode；命令会创建独立测试数据，不调用真实模型，输出目录必须尚不存在。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 scripts/verify-dsh-desktop.py --suite composer-environment --evidence-dir /tmp/dravion-composer-check
python3 docs/reports/assets/2026-11-25-conversation-management/verify-window.py --root /Users/dragonfly/codeproject/Dravion --output /tmp/dravion-composer-window --app /Applications/Dravion.app --suite right-panel
```

## 参考

本轮需求、来源与完整完成记录分别保留在[需求](../requirements.md#composer-environment-20261125)、[源码来源](../source-provenance.md)和[U 阶段完成记录](../milestones/U-universal-desktop.md#composer-environment-20261125)。

实现位于 `apps/desktop-client/renderer/composer-workspace.tsx`、`composer.css`、`message-navigation.tsx` 和上游 Composer 挂载处；复用已有 SidebarPopoverMenu、系统目录选择器及消息导航持久化，没有新增依赖。
