# 主题配置入口与权限文字配色

日期：2026-11-20。范围：U 桌面外观设置、输入区权限文字、构建与安装验证。

同日补充：用户随后明确希望“更偏橙色”，权限文字已按[橙色调整报告](2026-11-20-composer-permission-orange.md)修订并安装。下文保留本批金色方案的历史验证，最新安装包身份以补充报告为准。

## 当前结论

外观配置入口、系统主题同步和权限文字配色已完成，已通过实际安装包的界面验收并安装重开。用户现在可以从常用设置直接选择主题，选择会自动保存。

正式应用为 Dravion 0.1.0，构建 `20261120190957`，安装在 `/Applications/Dravion.app`。本轮替换的旧 App、额外候选副本和可再生成的构建文件已清理，业务数据保留。

## 用户能看到的变化

左下角“调度与设置”的功能导航新增“外观与主题”，侧栏版本菜单也提供同名入口。页面直接展示浅色、深色、跟随系统和 13 张现有主题色卡，名称和配色说明均使用中文。选择即时生效并保存在当前设备；原“应用设置”共用同一份状态。

系统改变深浅色时，色卡选中状态同步更新。此前只订阅固定的 system 字符串，系统已变色而 React 不重新渲染，可能使色卡停留在旧选择。现在订阅实际生效的主题；模式按钮增加方向键、Home／End 和单一 Tab 停靠点。

“完全访问”文字从偏红橙调整为琥珀金色，浅色为 `#946200`，深色为 `#e5b95c`。透明底、细线盾牌、原审批与执行权限保持，悬停背景由同一文字色生成。

## 参考与验证边界

CUA 拒绝访问 `com.openai.codex`，错误为“Computer Use is not allowed to use the app 'com.openai.codex' for safety reasons.” 本轮没有绕过该限制。颜色依据已有用户参考的金色风格调整，不能宣称已与当前 Codex 官方色值逐像素核对。

桌面验收使用隔离夹具，不对日常账号或业务数据执行操作，不调用真实模型。跨平台实机与服务器验收不在本次主题修复范围。

## 证据

验证日志、窗口截图及构建安装回执保存在 [本轮证据目录](assets/2026-11-20-theme-permission-colors/)。以下验证来自最终修订后的源码，完整日志可用于复核范围。

| 检查 | 结果 | 记录 |
| --- | --- | --- |
| 导航回归 | 3 项通过 | [日志](assets/2026-11-20-theme-permission-colors/navigation-final.log) |
| 桌面类型检查 | 通过 | [日志](assets/2026-11-20-theme-permission-colors/typecheck-final.log) |
| npm run verify | 1,493 项通过，1 项既有跳过；26.25 秒 | [回执](assets/2026-11-20-theme-permission-colors/repository-final/verification.json)、[日志](assets/2026-11-20-theme-permission-colors/repository-final/repository-validation.txt) |
| 开发版 Electron 操作 | 两个入口、全部色卡、系统跟随、重开保存、中文、键盘、小窗口通过 | [结果](assets/2026-11-20-theme-permission-colors/gui-localized/result.json) |
| 文字与布局 | 浅色对比度 5.24:1，深色 8.97:1；900×640 最后一张色卡可点击，无横向溢出 | [实测](assets/2026-11-20-theme-permission-colors/gui-localized/appearance-checks.json) |
| 最终包 Electron 操作 | 上述功能全部复验通过，无 renderer 异常或意外接口错误 | [包内结果](assets/2026-11-20-theme-permission-colors/gui-packaged/result.json)、[包内实测](assets/2026-11-20-theme-permission-colors/gui-packaged/appearance-checks.json) |

单组后端测试使用 60 秒进程组硬超时；Electron 专项同样有 60 秒上限，结束后正常退出并清除夹具目录。开发版的[清理记录](assets/2026-11-20-theme-permission-colors/gui-localized/fixture-cleanup.json)确认本次窗口、业务夹具和缓存已经关闭或删除。

初次导航测试从仓库根调用了只匹配相对 test 目录的配置，因此未找到测试；更正工作目录后通过。首轮 GUI 测得浅色对比度 4.42:1，随后加深颜色并在减少动态的稳态下重测；中文名称初次因未登记英文基础键而没有被国际化函数识别，已补齐基础键并增加可见中文断言。失败与中间结果均保留，没有将失败算作通过。

以下截图来自最终 App 包的真实 Electron 窗口，使用隔离夹具。设置内的滚动容器允许访问全部色卡；小窗口没有把最后一张卡或模式控件藏到不可操作区域。另见[深色主题页](assets/2026-11-20-theme-permission-colors/gui-packaged/appearance-dark.png)、[浅色小窗口](assets/2026-11-20-theme-permission-colors/gui-packaged/appearance-small-daylight.png)及[深色小窗口](assets/2026-11-20-theme-permission-colors/gui-packaged/appearance-small-midnight.png)。

![主题设置与中文色卡](assets/2026-11-20-theme-permission-colors/gui-packaged/appearance-light.png)

输入区的两张细节图分别展示浅色与深色权限文字。只验证本轮色值和透明底，没有执行权限切换或真实模型调用。

![浅色完全访问文字](assets/2026-11-20-theme-permission-colors/gui-packaged/permission-daylight.png)

![深色完全访问文字](assets/2026-11-20-theme-permission-colors/gui-packaged/permission-midnight.png)

### 构建、安装与清理

[构建回执](assets/2026-11-20-theme-permission-colors/package/build.json)确认 4,049 个输入在构建前后一致，严格签名通过；[最终源码复核](assets/2026-11-20-theme-permission-colors/package/source-final.json)仍为同一组合摘要。包内验收结束后正常退出，本次调试端口与夹具目录均已清理。

[安装回执](assets/2026-11-20-theme-permission-colors/package/install.json)确认旧 App 正常退出，新版主进程和原生宿主已运行，没有调试参数。安装前后 314 条消息、136 条分工、配置、知识库、文件产物与数据库状态均一致；安装器未写入业务数据。

[旧 App 清理](assets/2026-11-20-theme-permission-colors/old-app-cleanup-final.json)只删除本次替换的 `20261120184635`，额外候选副本由安装器删除。[产物清理](assets/2026-11-20-theme-permission-colors/cleanup-final.json)按固定清单与进程占用检查删除 37 项可再生成文件，共约 2.43 GB 分配空间；[发布目录清理](assets/2026-11-20-theme-permission-colors/release-cleanup.json)删除本轮残留元数据。没有清空废纸篓，其他并行任务的候选目录保留。

[最终安装复核](assets/2026-11-20-theme-permission-colors/installed-verification.json)再次核对签名、包摘要、进程、15 个本轮文件、全部源码输入，以及各次验收窗口的清理结果。源码、依赖、运行 sidecar、备份和用户数据保留。

## 自行复核

打开 Dravion，点击左下角设置，再点击“外观与主题”。选择浅色、深色或一张色卡；关闭设置并重开，选择应保留。选择“跟随系统”后修改系统外观，页面和选中色卡应一同更新。

开发环境可复用 `apps/desktop-client/scripts/smoke-electron.mjs --appearance` 运行隔离验收；须先构建 renderer／host，并指定已验证的原生宿主和独立证据目录。

复验当前安装包可以使用下面的命令，需要仓库依赖仍在；它创建独立夹具并在结束后关闭本次窗口、删除夹具，不修改日常数据。输出目录应使用新的路径，避免覆盖本次永久证据。

```sh
cd /Users/dragonfly/codeproject/Dravion
DRAVION_WORKSPACE_FIXTURE=1 \
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
DRAVION_SMOKE_OUTPUT='/tmp/dravion-theme-review' \
  node apps/desktop-client/scripts/smoke-electron.mjs --appearance
```

## 关联记录

本项细化 [R29／R82 的需求](../requirements.md#theme-permission-colors-requirements-20261120)，完成情况记入 [U 阶段](../milestones/U-universal-desktop.md#theme-permission-colors-20261120)。页面位于 `apps/desktop-client/renderer/appearance.tsx`，权限颜色位于 `apps/desktop-client/renderer/composer.css`；主题机制复用说明见[来源登记](../source-provenance.md)，上游定向变更见 `third_party/openmausbot-ui/DRAVION-PATCHES.md`。
