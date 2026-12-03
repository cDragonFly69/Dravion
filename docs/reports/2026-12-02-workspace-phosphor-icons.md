# 工作区底栏 Phosphor 图标

工作区板已换成 Phosphor 的双层填充看板图标，相邻定位按钮也换成同系列图标。系统安装版已包含这次替换，明暗主题、鼠标与键盘操作验证通过。本任务于 2026 年 12 月 2 日开始，12 月 3 日完成。

## 用户可见的变化

侧栏底部「工作区板」采用 Kanban Duotone。「显示当前项」由我选择 Crosshair Simple Duotone，使相邻两枚图标具有一致的形状和填充层次。图标使用现有主题颜色，实际大小为 20 × 20 像素，按钮点击区域为 36 × 36 像素。

工作区板支持点击与 Enter 打开、Esc 关闭。定位按钮可展开当前聊天所在的折叠项目，空工作区时显示不可用状态。悬停提示和装饰图标的无障碍属性均已核对。

## 检查限制

整仓增量门禁在 `git merge-base origin/main HEAD` 退出，当前分支与该远端引用缺少共同祖先。修复仓库比较基线后才能执行该门禁。最终 Web 类型检查、定向格式及 lint 检查均通过。[增量门禁](assets/2026-12-02-workspace-phosphor-icons/changed-check.txt) · [Web 类型检查](assets/2026-12-02-workspace-phosphor-icons/typecheck-web.txt)

## 验证证据

桌面验证使用 macOS ARM64 安装包的独立副本，在 1280 × 800 隐藏窗口和合成资料中运行。两种主题均检查了图形路径、透明层、提示、鼠标开关、Enter 与 Esc，并检查定位操作。最终页面错误、失败资源请求和测试进程残留均为 0。[桌面回执](assets/2026-12-02-workspace-phosphor-icons/desktop.json) · [验证脚本](assets/2026-12-02-workspace-phosphor-icons/verify-desktop.mts)

下图来自安装版副本的实际工具栏。左侧为定位，右侧为工作区板。

![浅色工具栏](assets/2026-12-02-workspace-phosphor-icons/desktop-toolbar-light.png)

![深色工具栏](assets/2026-12-02-workspace-phosphor-icons/desktop-toolbar-dark.png)

工作区板打开后的完整窗口也已留存。[浅色工作区板](assets/2026-12-02-workspace-phosphor-icons/desktop-board-light.png) · [深色工作区板](assets/2026-12-02-workspace-phosphor-icons/desktop-board-dark.png)

5 个源码文件与桌面验证脚本通过格式和 lint 检查，生产 JavaScript 构建及签名候选包生成成功。此前的组件截图覆盖普通态和选中态，首张深色截图记录过一个未注明 URL 的 404，最终安装版桌面验证的资源请求正常。[格式](assets/2026-12-02-workspace-phosphor-icons/source-format.txt) · [lint](assets/2026-12-02-workspace-phosphor-icons/source-lint.txt) · [构建](assets/2026-12-02-workspace-phosphor-icons/build.txt) · [组件截图回执](assets/2026-12-02-workspace-phosphor-icons/fixtures.json)

早期候选包的验证等待 `window.api` 超时。改用系统新版本后，验证还遇到首次使用提示及其淡出期间的悬停抑制，脚本随后按实际操作流程关闭提示，并等待新的悬停手势。原始失败回执保留，最终验证通过。[启动超时](assets/2026-12-02-workspace-phosphor-icons/desktop-initial-failure.json) · [首次提示](assets/2026-12-02-workspace-phosphor-icons/desktop-hint-failure.json) · [淡出过渡](assets/2026-12-02-workspace-phosphor-icons/desktop-hint-transition-failure.json)

## 安装与来源

交付核验时，`/Applications/Tavro.app` 的版本为 `1.4.214-local.1796264691530.c276d0b22a8a`。并行任务生成的安装版已经包含两枚图标，本次对其独立副本完成验证，再核对系统包的全部 18,288 个文件或链接条目，差异为 0。整个包的深度严格签名检查通过，签名身份与既有固定证书一致。[安装内容](assets/2026-12-02-workspace-phosphor-icons/installation.json) · [签名](assets/2026-12-02-workspace-phosphor-icons/signatures.json)

安装版 ASAR 的 SHA-256 为 `b0baa7414b030871fbd56c8360e364a3a2c232c2c424cf864a46318106550a0c`。原始 SVG 来自官方 `@phosphor-icons/core@2.1.1`，下载完整性核验通过，React 组件的路径与官方图形一致。MIT 许可证已随安装包交付，版权与来源已登记。[来源与哈希](assets/2026-12-02-workspace-phosphor-icons/source.json) · [图形核验](assets/2026-12-02-workspace-phosphor-icons/source-geometry.json) · [来源登记](../source-provenance.md#workspace-phosphor-icons-20261202)

## 复核方法

在 macOS 仓库根目录使用 Node 24 和 pnpm 12.18.0。先复制当前安装包，再运行脚本，可复现隐藏窗口中的合成项目及两种主题检查。脚本结束会清理本次测试应用、守护进程和临时资料。

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export TAVRO_BACKGROUND_LAUNCH=1
review_dir=$(mktemp -d /private/tmp/tavro-workspace-icons-review.XXXXXX)
ditto /Applications/Tavro.app "$review_dir/Tavro.app"
node --import tsx docs/reports/assets/2026-12-02-workspace-phosphor-icons/verify-desktop.mts "$review_dir/Tavro.app/Contents/MacOS/Tavro"
python3 docs/reports/assets/2026-12-02-workspace-phosphor-icons/verify-installed.py "$review_dir/Tavro.app"
```

截图、来源、校验回执与复核脚本均保存在报告证据目录。临时安装副本和候选构建位于 `.dravion/workspace-phosphor-icons/`，随构建目录清理。

## 参考

本次对应 R97 的工作区标识补充需求，完成记录已加入 OT 阶段。[需求](../requirements.md#r97-workspace-phosphor-icons-20261202) · [完成记录](../milestones/OT-desktop.md#workspace-phosphor-icons-20261202)

图形组件接入既有侧栏按钮。实现与许可证可直接查阅。[工作区板图标](../../src/renderer/src/components/icons/WorkspaceBoardIcon.tsx) · [定位图标](../../src/renderer/src/components/icons/RevealCurrentIcon.tsx) · [工具栏](../../src/renderer/src/components/sidebar/chrome/SidebarToolbar.tsx) · [许可证](../../resources/licenses/phosphor-icons/LICENSE)
