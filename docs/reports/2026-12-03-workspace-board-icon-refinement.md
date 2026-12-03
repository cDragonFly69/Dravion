# 看板图标的小尺寸优化

优化后的看板图标已包含在本机 Tavro 安装版中，系统签名、安装内容一致性和明暗主题下的桌面交互均已验证。

## 已完成的变化

我选择了完整圆角外框和三列高低错落的分离卡片，以增强小尺寸下的看板辨识度。图形使用主题颜色和 0.2 透明填充层，接入现有工具栏按钮。桌面实测图形为 20 × 20 像素，点击区域为 36 × 36 像素。

下面两张截图取自签名安装包的独立测试副本，分别展示浅色和深色底栏。

![浅色新版](assets/2026-12-03-workspace-board-icon-refinement/desktop-toolbar-light.png)

![深色新版](assets/2026-12-03-workspace-board-icon-refinement/desktop-toolbar-dark.png)

旧版工具栏截图保留用于对照。[浅色旧版](assets/2026-12-03-workspace-board-icon-refinement/before-light.png) · [深色旧版](assets/2026-12-03-workspace-board-icon-refinement/before-dark.png)

本机安装包由并行任务更新并包含此次图标。本轮验证版本为 `1.4.214-local.1796267104588.c276d0b22a8a`，测试副本与 `/Applications/Tavro.app` 的 18,290 项文件、链接及权限记录完全一致。ASAR SHA-256 为 `f4ec908d62ff7db7ac066ec336cc5ceb4f88a4536bd83bf2e0cae9006b0fd665`。[安装回执](assets/2026-12-03-workspace-board-icon-refinement/installation.json)

## 检查限制

整仓增量门禁因 `git merge-base origin/main HEAD` 缺少共同祖先退出，该门禁结果仍未取得。恢复门禁需要可比较的 Git 基线。本次保留现有 Git 历史，并以定向格式、lint、全量 Web 类型检查、生产构建和安装包桌面验证提供交付证据。[门禁](assets/2026-12-03-workspace-board-icon-refinement/changed-check.txt)

首次组件夹具深色截图曾记录一个未注明地址的 404，其他 3 张无页面错误。最终安装包的明暗主题验证中，页面错误与失败资源请求均为 0。桌面运行证据覆盖本机 macOS ARM64、1280 × 800 视口和合成项目数据。[组件回执](assets/2026-12-03-workspace-board-icon-refinement/fixtures.json) · [桌面回执](assets/2026-12-03-workspace-board-icon-refinement/desktop.json)

## 验证证据

定向格式、lint、全量 Web 类型检查及生产 JavaScript 构建通过。编译包中的图形路径与保存的 SVG 一致，Phosphor MIT 许可证文件哈希与仓库一致。[格式](assets/2026-12-03-workspace-board-icon-refinement/format.txt) · [lint](assets/2026-12-03-workspace-board-icon-refinement/lint.txt) · [类型检查](assets/2026-12-03-workspace-board-icon-refinement/typecheck-web.txt) · [构建](assets/2026-12-03-workspace-board-icon-refinement/build.txt) · [安装回执](assets/2026-12-03-workspace-board-icon-refinement/installation.json)

安装包副本以独立配置在隐藏窗口完成真实桌面交互。浅深主题下均核对图形路径、透明层、无障碍属性、尺寸和悬停提示，通过鼠标打开、Enter 打开与 Esc 关闭。定位按钮能够展开当前项目，空状态下保持禁用，首次位置提示正常消失。测试结束后相关进程残留为 0。[桌面回执](assets/2026-12-03-workspace-board-icon-refinement/desktop.json) · [浅色工作区板](assets/2026-12-03-workspace-board-icon-refinement/desktop-board-light.png) · [深色工作区板](assets/2026-12-03-workspace-board-icon-refinement/desktop-board-dark.png)

安装包与测试副本均通过 `codesign --verify --deep --strict`，Team 为 `GLW4LC32UW`，签名身份为已固定的 Apple Development 证书。验证脚本再次读取安装文件清单，确认验证期间内容稳定。[签名回执](assets/2026-12-03-workspace-board-icon-refinement/signatures.json) · [交付状态](assets/2026-12-03-workspace-board-icon-refinement/delivery-state.json)

早期签名打包的审批超时及沙箱中无法读取固定证书身份的失败记录保留。用户授权后，隐藏桌面验证的首次审批也超时，重试成功执行，最终签名核验通过。[早期打包记录](assets/2026-12-03-workspace-board-icon-refinement/package.txt)

## 复核方法

在已安装 Tavro 的 macOS 上进入仓库根目录，使用 Node 24 和现有依赖。下面命令复用本次脚本，建立安装包副本并保存桌面及签名回执。系统签名核验需要能够读取系统证书信任的执行环境。

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export TAVRO_BACKGROUND_LAUNCH=1
icon_verification_dir=$(mktemp -d /private/tmp/tavro-board-icons.XXXXXX)
ditto /Applications/Tavro.app "$icon_verification_dir/Tavro.app"
node --import tsx docs/reports/assets/2026-12-02-workspace-phosphor-icons/verify-desktop.mts "$icon_verification_dir/Tavro.app/Contents/MacOS/Tavro" docs/reports/assets/2026-12-03-workspace-board-icon-refinement
python3 docs/reports/assets/2026-12-02-workspace-phosphor-icons/verify-installed.py "$icon_verification_dir/Tavro.app" docs/reports/assets/2026-12-03-workspace-board-icon-refinement
rm -rf "$icon_verification_dir"
```

## 参考

本次使用已登记的 Phosphor 图形风格继续适配，修改后的几何、来源和完成记录已保存。[需求](../requirements.md#r97-workspace-board-icon-refinement-20261203) · [来源](../source-provenance.md#workspace-board-icon-refinement-20261203) · [阶段记录](../milestones/OT-desktop.md#workspace-board-icon-refinement-20261203) · [图标组件](../../src/renderer/src/components/icons/WorkspaceBoardIcon.tsx) · [图形回执](assets/2026-12-03-workspace-board-icon-refinement/source.json)
