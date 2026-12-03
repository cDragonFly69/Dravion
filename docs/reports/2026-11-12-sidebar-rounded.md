# R92 首页 Bot 圆形高亮与员工圆角

日期：2026-11-12
范围：首页 Bot 与员工行的外观及交互状态，不含员工调度或原生宿主修复。
状态：已完成用户选择的第二种方案，未替换已安装应用。

后续头像边缘反馈已修复，当前方案见[边缘空隙修复报告](2026-11-12-avatar-edge-gap.md)。本页的 68px 高亮保留为上一轮记录，最新版本与 56px 头像同尺寸贴合。

## 1. 一句话结论

已按你选择的第二个方案统一为头像圆形高亮，员工行保留柔和圆角，当前共享前端通过验证。设计分歧已经解决，已安装应用没有被替换。

## 2. 做完了什么

Bot 只在头像外围显示直径 68px 的圆形底色，名字留在圆形外，不再把头像和名字一起包进卡片。原来的 56px 头像和 78×92px 点击区域保持不变，悬浮浅、选中略深。

员工行两边统一为 16px 圆角。Bot 和员工行使用 170ms 过渡，鼠标进入已选中项时底色保持稳定；状态点外圈与背景使用同一颜色来源。键盘焦点仍可见，减少动态效果时遵守全局 0.01ms 上限，不增加持续动画。

保留另一项任务的“员工／项目群聊”导航，以及点击头像打开详情、点击名字进入会话等行为。删除旧 22px 卡片和重复的圆角、过渡规则，外观尺寸与动效只由 `apps/desktop-client/renderer/sidebar-workspace.css` 管理；员工底色仍复用共享主题变量，没有新增组件或改变调度逻辑。

## 3. 没做完什么

本轮没有执行整包安装，因此已安装版本不会因源码修改自动更新。当前交付是源码、实测截图和验证记录；Mac 原生宿主及 Windows 实机不计入本次验收，安装更新需要另行执行。

没有未决的外观选择，也不需要你修复开发环境。旧卡片阶段的原生启动错误保留在历史记录中，本轮未重验，不把历史错误写成当前仍然存在的问题。

## 4. 证据

### 界面截图

下图来自最终圆形方案的真实共享 React 前端，不是设计示例图。独立 Electron 测试包使用既有 `PortableRuntime` 和 `PortableFixtureRunner`，仅操作临时数据，没有调用真实模型或读取用户会话。

左边浅色、右边深色；Bot 已选中，第一名员工处于悬浮状态。截图证明外观和交互状态，不证明原生安装版功能。

![圆形 Bot 高亮与 16px 员工圆角，浅深色实测对照](assets/2026-11-12-sidebar-rounded/circle/sidebar-light-dark.png)

完整页面、Bot 悬浮、员工选中和键盘焦点截图位于[最终方案证据目录](assets/2026-11-12-sidebar-rounded/circle/)。两次隔离窗口都已退出，临时数据和缓存已删除，调试端口 60431、60965 均确认关闭。

先前的[两种方案对比图](assets/2026-11-12-sidebar-rounded/comparison-selected-light.png)仍保留供追溯，属于设计预览。你已明确选择其中第二种，不再等待确认。

### 自动验证

视觉专项 9 组检查通过，覆盖浅深色、圆形尺寸、员工圆角、选中悬浮稳定、状态点颜色、键盘焦点、减少动态效果、无页面异常及退出清理。逐项结果见 [result.json](assets/2026-11-12-sidebar-rounded/circle/result.json)，实际 CSS 值见 [visual-states.json](assets/2026-11-12-sidebar-rounded/circle/visual-states.json)。

本次最终方案的检查结果如下，测试命令均设置 60 秒硬超时。命令、退出码和源码摘要保存在 [validation.json](assets/2026-11-12-sidebar-rounded/circle/validation.json)。

- 侧栏专项 27 项通过，包括新增的圆形背景与状态点同色回归。
- 桌面单元测试 21 个文件、319 项通过，桌面类型检查通过。
- 根仓 `npm run verify` 完整通过，包括边界、许可、架构清单、4 项架构审计测试、根仓类型检查及 50 个文件、568 项测试。

首次完整检查误扫了独立构建产物；将本轮产物移入现有 `dist` 排除目录后重跑通过，没有修改边界检查规则或刷新架构基线。旧卡片阶段的测试结果保留为历史证据，不与本轮计数混用。

### 构建与范围

最终 Renderer 构建通过，用时 17.81 秒；显式隔离测试 Host 构建通过。用于截图的 App 代码块 SHA-256 为 `86817f8bb43301d48c6071e8528537ed5982b2b3cf30e21563ac076aa28696b6`；测试包的适配范围见 [fixture-scope.json](assets/2026-11-12-sidebar-rounded/circle/fixture-scope.json)。

完整构建、测试和启动日志留在 `apps/desktop-client/.build/sidebar-rounded/`，随构建目录清理；关键结果、源码摘要、截图和清理证明已经复制到本报告的证据目录。没有把测试 Host 当作可分发安装包。

## 6. 怎么自己复核

先查看截图和 CSS 实测记录即可复核外观，不需要调用模型或接触现有用户数据。代码检查的前置条件是 Node.js 22 及以上、已安装仓库依赖；下列构建使用独立输出目录，不覆盖共享运行目录。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run test:sidebar --workspace @dravion/desktop-client
npm test --workspace @dravion/desktop-client
npm run typecheck --workspace @dravion/desktop-client
npm run verify
npm run build:ui --workspace @dravion/desktop-client -- --outDir .build/sidebar-rounded/dist/renderer
```

这些命令不会替换 `/Applications/Dravion.app`，也不包含真实模型调用。

## 7. 参考

最终执行记录在[统一桌面阶段文档](../milestones/U-universal-desktop.md)的“首页 Bot 圆形方案最终确认与验证”小节。需求追溯为 [R92 对 R89 的修订](../requirements.md)，源码来源及补丁登记沿用 [source-provenance.md](../source-provenance.md) 与 `third_party/openmausbot-ui/DRAVION-PATCHES.md`。

本轮留在 `desktop/scheduler-visuals`，未提交、切换分支、创建 worktree 或安装应用。保留所有并行改动；仅更新本轮修改文件的补丁摘要，没有替其他任务更新无关文件的登记。
