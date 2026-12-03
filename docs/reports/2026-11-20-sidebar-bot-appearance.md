# U 阶段：侧栏主题与 Bot 外观修复

日期：2026-11-20。范围：R82／R89，用户本轮截图中的深色竖栏、红色 Bot 与持续左偏。

## 1. 一句话结论

侧栏和 Bot 的显示问题已修复，新版已安装并重新打开。浅色窗口使用浅色导航栏；Bot 的错误提醒保持米白、正向，双眼不再继承素材的左偏坐标，鼠标停止移动后会清除跟随偏移。安装前后消息、配置、任务、知识与产物均保持一致。

## 2. 做完了什么

**侧栏跟随主题。** 原竖栏的背景、前景、选中圆盘和提示框写死为深色，现在统一复用现有主题变量。布局和导航入口保持现有行为，浅深色下普通、选中与悬停图标均检查实际对比度。

**错误提醒不再定格红色、左倾。** 原 alerting 使用上游 34 号出错表情，序列结束后固定在红色、旋转 −6°。现在复用 13 号中性睁眼提醒；真实失败状态和聊天错误卡继续保留，员工默认官方头像不变。

**双眼居中且视线有明确归位。** 截图复核发现上游眼环自身也带有左偏坐标，所以还按当前双眼质心居中，保留形状与间距。窗口内移动鼠标仍会带动侧栏与顶栏 Bot；停止移动 1.2 秒后平滑清除偏移，离开窗口时开始回正。失焦、离屏或减少动态时立即清除剩余平滑偏移，避免暂停后仍朝一个方向定格；卸载同时释放事件和定时器。自然待机的小幅扫视仍保留。

检查还修正了员工工作状态的空列表类型推断：使用 `active.at(0)` 明确允许没有当前工作，避免员工管理页的“空闲”筛选无法通过类型检查。构建指纹补入实际引用的表情引擎目录，并按现有脚本刷新源码架构清单。

## 3. 本轮范围之外

截图中的 Codex 403 仍是服务端拒绝，原文为 “This account only allows Codex official clients”。本轮修复外观，不修改账号或执行器，不声称已解决该调用错误；没有新增真实模型调用。

## 4. 证据

验证过程、失败原因和复验记录保存在[验证记录](assets/2026-11-20-sidebar-bot-appearance/verification.json)。首次类型检查暴露空列表推断问题，修正后通过；首次全项目验证提示架构清单过期，运行既有生成命令后通过。最终全项目结果为 115 个测试文件通过、3 个跳过，共 1,477 项通过、10 项跳过；每个验证命令均设 60 秒进程组硬超时。

开发窗口复验还修正了两处测试问题：深色主题图标有 140 毫秒颜色过渡，需等实际样式稳定再采样；空聊天区另有一颗欢迎头像，视线检查需精确定位侧栏与聊天顶栏。原始失败及隔离进程清理记录保留，未将失败改写成通过。

最终[项目验证日志](assets/2026-11-20-sidebar-bot-appearance/verify-final.log)通过，全流程 22.93 秒；[桌面类型检查](assets/2026-11-20-sidebar-bot-appearance/desktop-typecheck-final.log)通过。[Bot 状态测试](assets/2026-11-20-sidebar-bot-appearance/mascot-state.log)7 项通过，覆盖已读失败、新运行优先与显式表情等原业务行为。[代码复核](assets/2026-11-20-sidebar-bot-appearance/change-review.json)和[差异检查](assets/2026-11-20-sidebar-bot-appearance/diff-check.json)记录本轮修改与格式结果。

### 包内实际窗口

[最终包内验收](assets/2026-11-20-sidebar-bot-appearance/gui-packaged/result.json)通过，包含官方头像、浅深色、两处 Bot 的颜色与双眼居中、跟随／归位、睡眠与庆祝、实际夹具任务、失焦／离屏／减少动态／卸载及失败消息保留。[主题采样](assets/2026-11-20-sidebar-bot-appearance/gui-packaged/avatar-checks.json)中普通图标对比度为浅色 5.61:1、深色 8.00:1；浅色竖栏背景为 RGB(245, 245, 245)。

[实际 SVG 采样](assets/2026-11-20-sidebar-bot-appearance/gui-packaged/ball-checks.json)中，提醒球体为 `#F3F0EA`、旋转 0°；双眼横坐标中点为 114.795，球体中心为 114.27，误差仅 0.525 个 viewBox 单位。原材料偏左约 31 个单位的情况已消除。暂停与卸载各采样五帧，仅一个唯一帧；活动状态五帧均发生变化。

下面展示浅色侧栏和中性提醒。截图来自隔离数据的真实 Electron 窗口；它证明呈现与操作，不证明真实模型账号可用。

![浅色侧栏与居中的中性提醒 Bot](assets/2026-11-20-sidebar-bot-appearance/gui-packaged/ball-neutral-alert.png)

[深色截图](assets/2026-11-20-sidebar-bot-appearance/gui-packaged/avatars-dark.png)和[失败提示仍可见的截图](assets/2026-11-20-sidebar-bot-appearance/gui-packaged/ball-with-visible-failure.png)提供另外两种状态。失焦检查使用 renderer 事件与已有控制逻辑，未声称模拟原生系统窗口切换。

### 构建与安装

[最终构建](assets/2026-11-20-sidebar-bot-appearance/package-final/build.json)为 Dravion 0.1.0／`20261120163905`，Apple Development 签名及严格校验通过。4,048 个输入构建前后一致，源码 SHA-256 为 `8fcd164e28f2ff31da5913c85a3a7af66edf625c16517f74d70879b07dfb9b97`；ASAR 为 `e272825fe47a0f96304c716700acd70530a280afb76c299286e317d88f126571`。[GUI 后源码核对](assets/2026-11-20-sidebar-bot-appearance/source-after-gui.json)仍为零差异。

首次构建期间加入双眼居中修正，也检测到并行员工页面的改动，因此该包被[源码一致性检查拒绝](assets/2026-11-20-sidebar-bot-appearance/package/rejected-build.json)，没有安装。最终包由稳定源码重新构建，保留同仓已有员工管理改动，其专项验证见[员工管理报告](2026-11-20-employee-management.md)。

[安装记录](assets/2026-11-20-sidebar-bot-appearance/package-final/install.json)确认 `/Applications/Dravion.app` 与验收包一致，主进程及原生宿主启动成功且没有调试参数。314 条消息、136 条历史分工及配置、知识、产物指纹全部保持一致，Workspace 仍是业务权威，安装器没有写入用户数据。本轮未增加公证、公开发布或跨平台实机验收声明。

[包内夹具清理](assets/2026-11-20-sidebar-bot-appearance/gui-packaged/fixture-cleanup.json)确认隔离 App 正常退出，临时业务目录已删除。[安装后独立核验](assets/2026-11-20-sidebar-bot-appearance/installed-verification.json)再次确认签名、包哈希、启动进程、4,048 个源码输入一致；四轮验收的调试端口均已关闭，夹具目录均不存在。

[旧 App 清理](assets/2026-11-20-sidebar-bot-appearance/cleanup/old-apps.json)只删除本轮未采用候选与被替换的旧版本，两项身份均逐一核验；安装器另已删除新版的重复构建副本。[构建清理](assets/2026-11-20-sidebar-bot-appearance/cleanup/build-artifacts.json)删除 31 个固定目标，释放约 2.42 GB 分配空间，保留源码、依赖、备份和用户数据。[剩余构建目录清理](assets/2026-11-20-sidebar-bot-appearance/cleanup/release-directories.json)移除本轮两处空发布目录及构建日志，没有清空其他废纸篓内容。

## 6. 怎么自己复核

打开安装后的 Dravion，在应用设置中切换浅色与深色，确认左侧窄栏跟随变化。移动鼠标观察两处 Bot 的视线，再停下约两秒；开启减少动态效果后应保持稳定。已有失败消息仍可展开查看。

开发复验需要本机 Node 依赖与已安装的 macOS App。以下命令自动创建、关闭并清理隔离实例，不修改日常数据：

```sh
cd /Users/dragonfly/codeproject/Dravion
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
DRAVION_SMOKE_OUTPUT=/tmp/dravion-sidebar-bot-recheck \
node apps/desktop-client/scripts/smoke-electron.mjs --avatar-greetings
```

## 7. 参考

本轮依据[需求 R82／R89](../requirements.md)、[U 阶段完成记录](../milestones/U-universal-desktop.md)和[来源登记](../source-provenance.md)。实现位于 `apps/desktop-client/renderer/muse-activity-rail.css`、`DravionMascot.tsx`、`ball-emotion.ts` 与 `third_party/aora-emotion-ball/engine.js`、`ball.js`；验收沿用现有 `smoke-avatar-greetings.mjs` 和 `smoke-emotion-ball.mjs`。

保留 `desktop/scheduler-visuals` 分支及所有既有改动，本轮未提交或推送。
