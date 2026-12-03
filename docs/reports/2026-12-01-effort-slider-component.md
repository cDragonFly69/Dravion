# 思考强度滑杆集成报告

日期：2026-12-01。范围：R97，普通聊天和 Code 共用的模型菜单。

## 1. 结论

用户提供的滑杆已接入现有思考等级入口，可以预览、提交和恢复当前模型的真实档位。包含新模型菜单和滑杆的签名版 App 已安装并打开，旧版已正常退出。

## 2. 做完了什么

菜单保留品牌栏、搜索和模型列表，底部改为当前等级、较快／更深入标记、刻度和滑块。拖动时连续跟手，松手才保存；键盘立即提交，Escape 可取消拖动。父层拒绝后恢复确认值，保存等待期间不能重复提交。

滑块吸附采用可中断弹簧，文字按切换方向滚动。当前模型确实提供 `ultracode` 档位时，显示附件的点阵尾迹、光脉冲和粒子效果。减少动态效果时保持静态轨道和选择反馈；canvas 帧循环在组件卸载、离屏和文档隐藏时停止。

默认档、不可调节说明、未列入目录的当前值和错误反馈沿用会话状态。演示六档没有成为生产固定档位，Ultracode 也不新增执行权限。普通聊天与 Code 通过原有会话工作台使用同一组件。

项目已有 React、TypeScript、Tailwind 4 和 shadcn 结构，无需安装。`components.json` 的 UI 别名指向 `src/renderer/src/components/ui/`；滑杆继续放在这里，全局主题在 `src/renderer/src/assets/main.css`，不会额外建立仓库根组件目录。原分段组件及其独占变体、旧宽滑杆样式已清理。

## 3. 验证边界

浏览器使用真实生产组件及合成会话目录，验证渲染、状态和保存回调。后续签名安装包在隐藏 Electron 窗口中完成聊天和 Code 菜单检查，确认最大思考档位保存并在两种模式间共享；使用一次性合成资料，没有调用线上模型。

本次安装采用 2026-12-01 11:35:29（上海时间）开始的源码构建。其他会话在 11:40:56 继续修改的侧栏 `SectionHeader.tsx` 不在本包中；本任务的模型菜单和滑杆已进入安装包。[构建来源记录](assets/2026-12-01-effort-slider-component/install-source-comparison.json)

增量门禁通过 22 项、失败 9 项，与上一轮相同。失败涉及更新器主进程类型、迁移规则基线、其他页面本地化及 React compiler；报错源码与本轮文件没有交集。未扩大范围修改这些模块，前端类型检查单独通过。当前不需要用户补充信息。

## 4. 证据

15 组浏览器检查通过，页面异常和失败资源为 0。包含浅深主题、键盘、连续拖动、单次保存、取消、拒绝恢复、200ms 延迟、禁用、未知值、空档位、减少动态效果以及四种宽度和短窗口。每轮关闭自己的浏览器与 Vite。[交互回执](assets/2026-12-01-effort-slider-component/verification.json) · [复核脚本](assets/2026-12-01-effort-slider-component/verify-slider.mjs)

下图为合成模型目录中的生产菜单。320px 视口中弹层宽 296px，桌面弹层宽 416px，实际档位取自夹具中的会话选项。

![模型菜单与滑杆](assets/2026-12-01-effort-slider-component/menu-663.png)

独立夹具专门提供 Ultracode，以验证附件的像素绘制。它不会添加到真实模型目录。两种主题下，静态尾迹均检测到 3,630 个非透明像素；连续拖动时滑块中心与指针偏差小于 1 CSS 像素。

![Ultracode 像素效果](assets/2026-12-01-effort-slider-component/slider-animated.png)

窄窗、深色和短窗证据分别保存在[320px 菜单](assets/2026-12-01-effort-slider-component/menu-320.png)、[深色菜单](assets/2026-12-01-effort-slider-component/menu-1440.png)、[深色滑杆](assets/2026-12-01-effort-slider-component/slider-dark.png)及[300px 高度菜单](assets/2026-12-01-effort-slider-component/menu-short.png)。

最终生产资源构建用时 24.272 秒，preload 校验通过；前端类型检查退出码 0。本轮格式、oxlint、代码质量、设计系统、CSS 选择器、文件长度和导入边界检查均通过。[构建回执](assets/2026-12-01-effort-slider-component/verification/production-build.result.json) · [前端类型](assets/2026-12-01-effort-slider-component/verification/renderer-types.result.json) · [完整门禁输出](assets/2026-12-01-effort-slider-component/scoped-gate-output.txt) · [失败范围摘要](assets/2026-12-01-effort-slider-component/gate-analysis.json)

按用户后续要求完成安装。完整 release 构建用时 66.429 秒，随后纳入并发完成的目录显示改动，再构建 JavaScript 资源 36.805 秒、签名打包 30.979 秒。初次原生构建因 Command Line Tools 缺少 Intel Swift 库失败；仅为构建命令设置完整 Xcode 的 `DEVELOPER_DIR` 后通过，没有修改系统工具选择。

安装版本为 `1.4.214-local.1796096233489.c276d0b22a8a`，架构 arm64，沿用原有固定证书，深度严格签名校验通过。包内 1,345 个 renderer 资源、474 个主进程文件和 1 个 preload 与本次构建逐项一致；原生终端辅助进程成功创建 PTY。完整命令与结果见[release 构建](assets/2026-12-01-effort-slider-component/verification/install-release-build-xcode.result.json)、[最终资源构建](assets/2026-12-01-effort-slider-component/verification/install-final-javascript-build.result.json)、[签名打包](assets/2026-12-01-effort-slider-component/verification/install-final-arm64-package.txt)及[包核验回执](assets/2026-12-01-effort-slider-component/package-result.json)。

签名包的聊天和 Code 检查用时 11.147 秒，页面异常为 0，结束后临时资料和所启动进程全部清理。首轮检查脚本仍按旧名称“思考等级”定位滑杆，修正为实际名称“思考”后通过。[最终运行回执](assets/2026-12-01-effort-slider-component/packaged-ui-final/result.json) · [聊天截图](assets/2026-12-01-effort-slider-component/packaged-ui-final/installed-chat-picker.png) · [Code 截图](assets/2026-12-01-effort-slider-component/packaged-ui-final/installed-code-picker.png)

旧版进程 34088 接收正常退出请求后结束，安装采用同卷原子交换。正式新版进程 23763 从 `/Applications/Tavro.app/Contents/MacOS/Tavro` 启动，观测到 1 个可见窗口并稳定保持 10.4 秒，安装后签名和资源哈希复核通过。旧包保留在 `.dravion/effort-slider-component/previous-Tavro.app`，用户数据没有清理。[安装与启动回执](assets/2026-12-01-effort-slider-component/installation.json)

## 5. 自己复核

使用仓库已有 Node 24.22.3、pnpm 12.18.0 和项目依赖。浏览器命令只监听回环地址，脚本自动关闭独立无头浏览器；其他平台将 `TAVRO_FIXTURES_BROWSER` 指向本机 Chromium。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
TAVRO_BACKGROUND_LAUNCH=1 \
TAVRO_FIXTURES_BROWSER='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
timeout 180 node docs/reports/assets/2026-12-01-effort-slider-component/verify-slider.mjs
```

通常运行 `TAVRO_BACKGROUND_LAUNCH=1 timeout 900 pnpm check:changed --base=HEAD`。当前工作区存在大量其他迁移改动，本轮复用临时比较索引脚本，仅选择本轮文件执行同一门禁；真实 Git 索引保持不变。[门禁脚本](assets/2026-12-01-effort-slider-component/scoped-gate.mjs)

[本轮文件与指纹](assets/2026-12-01-effort-slider-component/source-files.json)和[可审阅补丁](assets/2026-12-01-effort-slider-component/source-changes.diff)记录实现差异。同一文档中由其他工作追加的“当前项目文件夹”记录已从本轮补丁中排除，工作区原文保留。

本机已安装包可以直接复核版本与签名，下面命令不启动或关闭应用。

```sh
/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' /Applications/Tavro.app/Contents/Info.plist
/usr/bin/codesign --verify --deep --strict /Applications/Tavro.app
shasum -a 256 /Applications/Tavro.app/Contents/Resources/app.asar
```

本次 `app.asar` 的 SHA256 为 `5ec85540ac6d0acf56d2da937a0c549156b62eaae50a98000de2ed1b1c5fc4d1`。安装流程复用已有正常退出、签名校验和原子交换实现，脚本保存在[打包入口](assets/2026-12-01-effort-slider-component/package-app.py)与[安装入口](assets/2026-12-01-effort-slider-component/install-built-app.py)。

## 6. 参考

本轮需求、来源、实现和验证记录可以从以下入口追溯。沿用当前分支，没有暂存、提交或推送。

- [R97 需求](../requirements.md#r97-effort-slider-component-20261201)及[OT 完成记录](../milestones/OT-desktop.md#effort-slider-component-20261201)。
- [来源登记](../source-provenance.md)及[完整用户组件](assets/2026-12-01-effort-slider-component/user-component.txt)。
- 实现：`src/renderer/src/components/ui/effort-slider.tsx`、`effort-slider-trail.ts`、`use-effort-slider-motion.ts`。
- 共用入口：`src/renderer/src/components/native-chat/session/options/controls/NativeChatReasoningCard.tsx`；Code 通过 `TerminalWorkbenchContainer.tsx` 使用同一会话工作台。
