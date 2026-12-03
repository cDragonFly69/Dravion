# 工作区面板与标签栏对齐修复

工作区面板已从完整标签栏下方展开，修复版已安装到本机。Tavro 已正常退出，重新打开即可使用。

## 已完成的变化

旧面板使用固定的 36 像素顶部偏移，标签栏已调整为 48 像素，因此面板覆盖了标签栏底部 12 像素。旧版隐藏桌面验证复现了该问题，标签底部的点击被面板拦截。[修复前测量](assets/2026-12-03-workspace-board-tab-clearance/before/tab-clearance.json)

共享顶部偏移现在直接读取现有 `--app-header-height`，工作区看板和智能体仪表盘随标签栏自动对齐。普通指针下为 48 像素，触控尺寸下为 52 像素。生产代码改动集中在原有共享尺寸定义中。[源码](../../src/renderer/src/app-shell/chrome/workspace-chrome-metrics.ts)

下面展示同一合成聊天在修复前后的标签栏。修复后标签圆角、底边和关闭按钮完整可见。

![修复前](assets/2026-12-03-workspace-board-tab-clearance/before/tabs-workspace-desktop-light.png)

![修复后](assets/2026-12-03-workspace-board-tab-clearance/tabs-workspace-desktop-light.png)

触控尺寸下的深色主题也与标签栏下沿对齐。

![深色触控尺寸](assets/2026-12-03-workspace-board-tab-clearance/tabs-workspace-touch-dark.png)

## 检查限制

整仓 `check:changed` 因 `git merge-base origin/main HEAD` 缺少共同祖先退出。取得整仓门禁结果需要可比较的 Git 基线。本轮通过定向格式、lint、完整 Web 类型检查、生产构建与签名安装包的桌面验证。[增量门禁](assets/2026-12-03-workspace-board-tab-clearance/changed-check.txt)

实际桌面运行验证覆盖本机 macOS ARM64。触控尺寸通过 Chromium 的触控仿真触发真实媒体查询，视口固定为 1280 × 800 和 900 × 700。[场景测量](assets/2026-12-03-workspace-board-tab-clearance/tab-clearance.json)

## 验证证据

两个面板、两个主题和三个尺寸场景共 12 项检查均通过。每项核对面板上沿、标签栏下沿、标签底部点击命中与关闭按钮命中。另已实际点击标签底部、关闭标签，完成 Escape 关闭和重新打开面板。最终页面错误、失败资源请求和测试进程残留均为 0。[桌面回执](assets/2026-12-03-workspace-board-tab-clearance/desktop.json) · [场景数据](assets/2026-12-03-workspace-board-tab-clearance/tab-clearance.json)

格式、lint、全量 Web 类型检查与 JavaScript 发布构建通过，发布构建期间本次源码哈希保持一致。首次打包缺少 Web 资源清单，复用项目标准 Web 投影命令补齐后签名打包通过。验证脚本曾错误要求点击已选标签后自动关闭面板，已按当前 Escape 交互规则纠正并完整重跑。[格式](assets/2026-12-03-workspace-board-tab-clearance/format.txt) · [lint](assets/2026-12-03-workspace-board-tab-clearance/lint.txt) · [类型检查](assets/2026-12-03-workspace-board-tab-clearance/typecheck-web.txt) · [构建](assets/2026-12-03-workspace-board-tab-clearance/build.txt) · [签名打包](assets/2026-12-03-workspace-board-tab-clearance/package-retry.txt)

已安装版本为 `1.4.214-local.1796270175245.c276d0b22a8a`，ASAR SHA-256 为 `1c45cdc423e192a10502ad989ed77e08b481e366a450e6ad1f2447faafece28b`。1,745 项源码及渲染资源哈希与验证构建一致，系统深度严格验签通过，固定 Team 为 `GLW4LC32UW`。安装使用正常退出和原子替换，旧版保留于任务构建目录。[安装回执](assets/2026-12-03-workspace-board-tab-clearance/installation.json) · [内容与签名](assets/2026-12-03-workspace-board-tab-clearance/package-result.json)

## 自行复核

重新打开本机 Tavro，打开一个聊天标签，再点击侧栏底部的工作区板按钮。标签应完整显示在面板上方，标签底部和关闭按钮都能操作。缩窄窗口或切换主题后重复查看即可。

自动复核需要 macOS、仓库现有依赖及 Node 24。在仓库根目录运行下列命令，脚本使用独立测试配置与隐藏窗口，结束时清理测试进程。

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export TAVRO_BACKGROUND_LAUNCH=1
timeout 900 node --import tsx docs/reports/assets/2026-12-02-workspace-phosphor-icons/verify-desktop.mts /Applications/Tavro.app/Contents/MacOS/Tavro docs/reports/assets/2026-12-03-workspace-board-tab-clearance --tab-clearance
python3 docs/reports/assets/2026-12-03-workspace-board-tab-clearance/verify-package.py /Applications/Tavro.app
```

## 参考

本次需求与完成记录已登记，用户原始截图与独立复现截图均已保存。[需求](../requirements.md#r97-workspace-board-tab-clearance-20261203) · [阶段记录](../milestones/OT-desktop.md#workspace-board-tab-clearance-20261203) · [用户截图](assets/2026-12-03-workspace-board-tab-clearance/user-reported.png)
