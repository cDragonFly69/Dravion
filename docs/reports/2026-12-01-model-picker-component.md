# 紧凑模型选择器集成报告

日期：2026-12-01。范围：R97，普通聊天与 Code 共用的模型菜单。

## 1. 结论

用户提供的紧凑模型菜单已接入现有组件。品牌浏览、搜索、模型选择与思考等级使用当前会话的数据和保存入口，组件交互检查通过。整仓门禁仍有其他模块的失败，本轮没有替换桌面安装包。

## 2. 做完了什么

菜单恢复为紧凑的左侧品牌栏、右侧搜索与模型列表，移除整窗尺寸、重复型号标题和宽滑杆。底部按当前模型提供文字分段，超过四档时另起一行；不支持调节时显示原因，保存中保留禁用状态。API 来源入口和 Fast 控制沿用既有流程。

搜索跨品牌匹配名称、型号、说明和品牌。真实匹配项排在手动型号项之前，避免按回车把搜索词保存成型号。清除按钮回到搜索框；Escape 在有搜索词时先清空，再次按下关闭菜单。品牌栏支持上下方向键及 Home/End，思考等级使用 Radix 的方向键选择、首尾焦点及空格确认。

项目已配置 React、TypeScript、Tailwind 和 shadcn，无需初始化或安装新的依赖。`components.json` 将 `@/components/ui` 指向 `src/renderer/src/components/ui/`，全局样式为 `src/renderer/src/assets/main.css`。沿用该目录能共用主题、无障碍和焦点处理，无需在仓库根另建同名目录。

模型列表仍使用现有 ModelPicker/Command，新增 `model-picker-thinking.tsx` 组合既有 RadioGroup，并为 RadioGroup 增加正式 segmented 变体。普通聊天与 Code 继续通过同一个会话工作台和菜单组件使用这些修改。没有新增模型目录、执行器或设置保存副本。

## 3. 验证范围与限制

本轮验证的是生产组件在合成目录中的渲染、键盘和保存回调，以及前端类型和生产资源构建。未调用真实模型、未运行完整 Electron/Code 工作台，也未生成或安装发布包；这些不作为本轮组件验收结论。

增量门禁 31 项中通过 22 项，失败 9 项。剩余报错包括主进程更新器类型不一致、迁移目录的规则基线、其他页面翻译缺失和 React compiler 问题。报错引用的源码与本轮修改文件没有交集；前端类型另行检查通过。没有扩大范围修改这些模块。[门禁输出](assets/2026-12-01-model-picker-component/scoped-gate-output.txt)和[失败范围摘要](assets/2026-12-01-model-picker-component/gate-analysis.json)保留完整依据。

## 4. 证据

17 组浏览器检查通过，覆盖浅深主题、五个窗口宽度、短窗口长目录滚动、跨品牌搜索、模型选择、思考等级、键盘、关闭重开、忙碌、不支持及空品牌状态。页面异常和失败资源均为 0，每轮测试浏览器及 Vite 服务已关闭。[交互回执](assets/2026-12-01-model-picker-component/verification.json) · [复核脚本](assets/2026-12-01-model-picker-component/verify-picker.mjs)

桌面视口菜单宽 416 CSS 像素，320px 视口菜单宽 296 CSS 像素。以下为合成夹具截图，展示真实生产组件，不代表真实账号或在线模型请求。

![浅色模型菜单](assets/2026-12-01-model-picker-component/picker-light.png)

![深色模型菜单](assets/2026-12-01-model-picker-component/picker-dark.png)

窄窗、短窗滚动和不可调节状态分别保存为[320px 截图](assets/2026-12-01-model-picker-component/picker-320.png)、[300px 高度截图](assets/2026-12-01-model-picker-component/picker-short-scroll.png)及[不可调节状态](assets/2026-12-01-model-picker-component/picker-no-effort.png)。

Node 24.22.3、pnpm 12.18.0 环境下，格式、lint、改动代码质量、设计系统和导入边界检查通过。前端类型检查的[回执](assets/2026-12-01-model-picker-component/verification/renderer-types.result.json)与[输出](assets/2026-12-01-model-picker-component/verification/renderer-types.txt)已保存；生产构建的[回执](assets/2026-12-01-model-picker-component/verification/production-build.result.json)与[输出](assets/2026-12-01-model-picker-component/verification/production-build.txt)另行记录。

初次无头启动缺少 Playwright 对应浏览器，随后显式使用已安装 Chrome 的独立无头进程。搜索回车和 Escape 的失败与修复前状态也已保留：[浏览器环境](assets/2026-12-01-model-picker-component/verification-missing-browser.json)、[搜索问题](assets/2026-12-01-model-picker-component/verification-search-before-fix.json)、[Escape 问题](assets/2026-12-01-model-picker-component/verification-escape-before-fix.json)。

## 5. 自己复核

在已安装项目依赖的本机，使用仓库现有 Node 24 与 pnpm 12.18.0。下列命令只启动本机夹具服务和独立无头浏览器，脚本结束时关闭它们；其他平台将 `TAVRO_FIXTURES_BROWSER` 指向已安装的 Chromium 可执行文件。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
TAVRO_BACKGROUND_LAUNCH=1 \
TAVRO_FIXTURES_BROWSER='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
timeout 180 node docs/reports/assets/2026-12-01-model-picker-component/verify-picker.mjs
```

常规门禁为 `timeout 900 pnpm check:changed --base=HEAD`。当前工作区有大批未提交迁移，因此本轮复用已有脚本建立临时比较基线，只选择本轮 17 个文件，再执行同一门禁；真实 Git 索引未修改。变化前后摘要和差异已保存在[文件清单](assets/2026-12-01-model-picker-component/source-files.json)及[本轮补丁](assets/2026-12-01-model-picker-component/source-changes.diff)。

## 6. 参考

需求与交付可通过以下记录相互追溯。此次沿用当前分支，没有暂存、提交或推送。

- [需求 R97](../requirements.md#r97-model-picker-component-20261201)及[OT 完成记录](../milestones/OT-desktop.md#model-picker-component-20261201)。
- [源码来源登记](../source-provenance.md)及[用户原始组件](assets/2026-12-01-model-picker-component/user-component.txt)。
- 共享组件：`src/renderer/src/components/ui/model-picker.tsx`、`model-picker-thinking.tsx`。
- 生产接线：`src/renderer/src/components/native-chat/session/options/controls/NativeChatSessionOptionPopover.tsx`。
- Code 共用入口：`src/renderer/src/components/terminal/workbench/TerminalWorkbenchContainer.tsx`。
