# D／FE 纯图标侧栏与悬浮反馈

日期：2026-11-09。范围：R65／ADR-051，替代同日的常驻中文标签要求。

## 1. 当前结果

侧栏已恢复纯图标，新版已安装并正常启动。悬浮反馈加入柔和高亮、轻微放大和从右侧淡入的名称提示；后台工作与收件箱继续收在“更多”。

## 2. 做完了什么

图标栏保留 52pt 宽度，按钮恢复为 36pt 方形，主入口间距为 6pt。当前 9 个直接入口和“更多”完整显示，设置与本机工作空间固定底部；所有入口保留完整无障碍名称。

悬浮后立即显示中性高亮，图标放大到 1.06 倍；停留 350 毫秒后，名称在 180 毫秒内淡入并向右移动 4pt，最终与按钮相隔 12pt。移开、点击、菜单打开、禁用或窗口失活时取消提示。减少动态效果时取消位移与缩放，保留高亮和提示。

“更多”中的后台工作、收件箱仍打开原页面。内容侧栏可以收起与恢复，图标选中标记保持稳定；滚动容器允许提示延伸到右侧，避免裁掉名称。

## 3. 尚未验证的部分

当前工具禁止读取 Codex 本体，因此本轮按轻量悬浮反馈实现，没有逐帧复刻其动画。原生工具也不提供单独移动鼠标的操作，真实鼠标悬浮的触发、退出时序和动画观感尚未自动化实测。

固定状态组件图已核对布局、颜色及减少动态效果下的尺寸；它们不能代替上述时序验证。用户可按第 6 节在已安装版本直接复核，不需要更改工具权限。

本轮只改导航展示，原生测试采用导航与会话选择的定向范围。此前全量测试的时序问题不属于本轮验收结论。

## 4. 证据

最终证据使用 delivery 前缀。浅深色隔离窗口与发行包的主程序在移除签名后摘要一致，证明截图来自本次交付代码；完整结果见 [验证记录](assets/2026-11-09-sidebar-icon-hover/verification-notes.md)。

- 自动检查：[仓库验证](assets/2026-11-09-sidebar-icon-hover/repository.json) 18.014 秒退出 0，边界、许可、类型与 28 文件／231 项测试通过。[原生构建](assets/2026-11-09-sidebar-icon-hover/stable-label-build.json) 27.581 秒退出 0；[导航与会话测试](assets/2026-11-09-sidebar-icon-hover/delivery-navigation-tests-results.txt) 7 项通过，命令 4.400 秒，测试进程组硬超时 60 秒。这些测试覆盖导航唯一性、收纳门槛与会话状态，不测量动画时序。
- 原生窗口：[浅色菜单](assets/2026-11-09-sidebar-icon-hover/delivery-light-more.png)、[深色菜单](assets/2026-11-09-sidebar-icon-hover/delivery-dark-more.png)、[后台工作](assets/2026-11-09-sidebar-icon-hover/delivery-background.png)、[收件箱](assets/2026-11-09-sidebar-icon-hover/delivery-inbox.png)、[深色收件箱](assets/2026-11-09-sidebar-icon-hover/delivery-dark-inbox.png)、[侧栏收起](assets/2026-11-09-sidebar-icon-hover/delivery-collapsed.png) 已实际检查。1020×700 点窗口入口完整，两个菜单项目、员工页切换及侧栏收起／恢复通过；使用隔离数据，没有发送模型消息。
- 固定状态：[浅色悬浮](assets/2026-11-09-sidebar-icon-hover/delivery-states/light-navigation-hover.png)、[深色悬浮](assets/2026-11-09-sidebar-icon-hover/delivery-states/dark-navigation-hover.png) 与 [减少动态效果](assets/2026-11-09-sidebar-icon-hover/delivery-states/dark-navigation-reduced.png) 使用生产组件离屏渲染。[图像清单](assets/2026-11-09-sidebar-icon-hover/delivery-image-manifest.json) 保存全部六张固定状态图，以及六张原生 JPEG 转 PNG 的尺寸、哈希和解码像素一致结果。

下图是最终浅色原生菜单，展示纯图标栏和固定收纳的两个入口。

![最终浅色原生窗口中的纯图标栏与更多菜单](assets/2026-11-09-sidebar-icon-hover/delivery-light-more.png)

### 安装与数据

[签名打包](assets/2026-11-09-sidebar-icon-hover/delivery-bundle.json) 208.652 秒退出 0。1.1.0／20261109194203 已安装，正式主程序 SHA-256 为 6572150d364a9102188157bf59a4e15cc3eee3e1cca1316a0a9c99af2b6241b0，严格深度验签通过；见 [安装记录](assets/2026-11-09-sidebar-icon-hover/delivery-installation.json)。

替换前确认空闲并正常退出，保留旧包用于回退。安装前后 150 条消息、41 项委派、29 项任务及内容摘要一致；员工、连接、路由、模型策略、项目、分组六组设置规范化摘要与逐字段摘要一致。仅对源码中定义为集合的 weekdays 排序，未改写配置；见 [数据核对](assets/2026-11-09-sidebar-icon-hover/delivery-data-preservation.json)。

正式应用已启动，显示 0 执行／0 排队；只保存 [导航和状态摘要](assets/2026-11-09-sidebar-icon-hover/delivery-installed-navigation.txt)，未把真实聊天正文写入报告。所有本轮 QA 已退出，没有本轮调试浏览器，正式应用保留运行；见 [运行与清理核对](assets/2026-11-09-sidebar-icon-hover/delivery-runtime.json)。

829 个登记输入在最终构建期间一致，三个导航文件到安装后仍一致。构建后另一个工作流继续修改聊天跟随底部的视图和测试，修改保留在工作区；本轮安装的是已验收的固定包，未把这两项后续变更算作已验收。文件与摘要见 [工作区核对](assets/2026-11-09-sidebar-icon-hover/delivery-workspace-audit.json)。

回退包与中间产物位于 platforms/desktop/.build/sidebar-icon-hover，随构建目录清理；回退包名为 installed-backup-20261109172244.app。报告引用的截图、结果摘录和摘要均已独立保存，不依赖临时目录。

## 6. 怎么自己复核

打开 Dravion，确认左侧只有图标。依次停在员工、应用和本机工作空间上，名称应从右侧出现，图标始终完整可见；移开后提示消失，点击仍正常切换。打开“更多”，分别进入后台工作和收件箱。

开启 macOS“辅助功能／显示／减少动态效果”后，重复悬浮操作：提示和高亮保留，位移和缩放取消。复核后可恢复原系统设置。

自动检查需要本机已有 Xcode、Swift 与桌面依赖。先在仓库根执行 `npm run verify`；在桌面目录完成 `swift build --build-tests` 后，按下面的 60 秒进程组上限运行定向测试，避免同时运行另一轮 SwiftPM 构建。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 - <<'PY'
import os, signal, subprocess
env = dict(os.environ, DEVELOPER_DIR='/Applications/Xcode.app/Contents/Developer')
process = subprocess.Popen(['swift', 'test', '--skip-build', '--filter',
    'KnowledgeNavTests|RelaySessionNavigationTests'], env=env, start_new_session=True)
try:
    raise SystemExit(process.wait(timeout=60))
except subprocess.TimeoutExpired:
    os.killpg(process.pid, signal.SIGKILL)
    process.wait()
    raise SystemExit('测试超过 60 秒，已停止测试进程组')
PY
```

## 7. 参考

需求与约定见 [R65](../requirements.md)、[ADR-051](../decisions.md) 和 [桌面界面规范](../../platforms/desktop/AGENTS.md)。完成记录归入 [D 阶段](../milestones/D-desktop-client.md) 与 [FE 阶段](../milestones/E-frontend-integration.md)。

实现复用已有 `RelayNavigationRail`、`RelayNavigationTooltip` 和 `RelayInteractionMotion`，未引入外部组件或依赖。本轮产品改动只有 [导航栏](../../platforms/desktop/Sources/Relay/RelayNavigation.swift)、[悬浮组件](../../platforms/desktop/Sources/Relay/RelayNavigationTooltip.swift) 和 [夹具渲染](../../platforms/desktop/Sources/Relay/RelayFixtureRenderer.swift)，相对本轮起点的改动见 [源码补丁](assets/2026-11-09-sidebar-icon-hover/navigation-changes.patch)。

此前的中文标签报告保留为历史记录，最新要求以本报告为准。代码保留在原分支，未提交、推送或切换分支。
