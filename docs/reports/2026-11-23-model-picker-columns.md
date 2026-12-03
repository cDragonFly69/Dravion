# 模型选择三列浮层

2026 年 11 月 23 日，按用户图 1 调整模型选择，关联 R29／R67／R72／R82／R96。

## 当前状态

模型选择已改为左侧图标栏、中间搜索与模型列表、右侧思考等级，并恢复品牌图标原色。选择后立即应用，浮层保持打开，可以连续调整模型和等级。版本 `0.1.0 / 20261123220807` 已于 2026 年 11 月 23 日 22 时 33 分安装到 `/Applications/Dravion.app` 并重新打开，正式安装包核验通过。

## 界面与操作

左侧将客户端收成纵向图标，悬停显示名称，上下键可切换。中间列表采用单行模型名称，当前选择打勾，来源分组与多个连接仍可明确选择。搜索框位于列表顶部，输入后按 Enter 可直接选中结果。

右侧只显示当前模型声明的等级及客户端默认。切换模型后，如果旧等级不受支持，显示尚未应用的候选与原因，明确选择兼容等级后保存。读取目录时暂停模型和等级写入，读取失败显示对应来源，并提供重试。

本轮采用 520×376 像素首选浮层，常规三列宽度为 48、330、142 像素，500 像素窗口内为 40、336、108 像素。尺寸属于本轮实施判断。顶部整块空间用于模型选择，用量可通过原输入框圆环和侧栏入口查看。长模型名称在行内省略，悬停可查看完整名称与 ID。

点击即保存并保持浮层打开，也是本轮为连续操作作出的交互选择。保存仍沿用会话与员工默认的原有串行队列，运行中的调用保持其开始时的配置，后续调用采用新选择。

用户随后明确要求恢复选择模型时的品牌色，统一包已纳入这项调整。已复核 CSS 仅删除品牌图形的文字色覆盖和图片灰度规则，恢复两条原规则后摘要与三列初版完全一致。最终源码审查基线记录了原始摘要与授权增量，包核验自动使用更新后的基线。[品牌色交接](assets/2026-11-23-model-brand-colors/handoff.json)和[精确改动](assets/2026-11-23-model-brand-colors/proposed.patch)

## 验证范围

本轮使用 macOS Electron 的隔离工作区、临时数据库和本地 HTTP 供应商夹具，真实模型调用为零。验证覆盖保存与重载、目录分页、同名模型的供应商归属、等级不兼容、键盘、浅深色与窄窗口。Windows 实机显示未在本轮验证。

用户参考图片只用于布局比较，截图里的模型名称、等级能力与快捷键没有写入产品配置。[参考图裁剪](assets/2026-11-23-model-picker-columns/reference-menu.jpg)和[调整前界面](assets/2026-11-23-model-picker-columns/before.png)

## 证据

模型与输入框相关 5 个文件、109 项测试通过，覆盖即时保存、面板保留、忙碌状态、加载禁写和旧等级处理。最终 UI 构建通过，17.851 秒，桌面类型检查通过，2.814 秒。生产源码审查记录包含三份文件的 SHA-256。[测试回执](assets/2026-11-23-model-picker-columns/model-access-final-layout.json)、[构建回执](assets/2026-11-23-model-picker-columns/build-layout-final.json)、[类型检查](assets/2026-11-23-model-picker-columns/typecheck-ready.json)和[源码审查](assets/2026-11-23-model-picker-columns/source-review.json)

最终 Electron 模型菜单 26 项、输入框控件 10 项通过。500×640 与 900×640 两种窗口的浅深色都验证三列位置、按钮可点击、当前模型完整可见及无横向溢出。供应商 401／403 响应通过实际本地 HTTP 请求产生，错误显示来源，刷新期间禁写，恢复后能够继续选择。[模型验收](assets/2026-11-23-model-picker-columns/model-picker-compact/result.json)、[输入框验收](assets/2026-11-23-model-picker-columns/composer-controls-final/result.json)和[布局几何](assets/2026-11-23-model-picker-columns/model-picker-compact/model-picker-geometry.json)

两组验收的页面异常均为零，进程正常退出，临时业务数据与隔离目录已删除。运行前后页面及执行入口指纹一致。[模型验收清理](assets/2026-11-23-model-picker-columns/model-picker-compact/fixture-cleanup.json)和[输入框验收清理](assets/2026-11-23-model-picker-columns/composer-controls-final/fixture-cleanup.json)

以下图片裁剪自最终正式候选的隔离 Electron 截图，已包含用户确认的品牌色恢复，模型名称为测试目录数据。完整截图与原始几何回执保存在同名证据目录。

![浅色三列模型浮层](assets/2026-11-23-model-picker-columns/packaged-preview-light.png)

![500 像素窄窗深色模型浮层](assets/2026-11-23-model-picker-columns/packaged-preview-dark.png)

整库 `npm run verify` 最终在 26.356 秒内通过，134 文件、1,771 项通过，3 文件与 10 项按原条件跳过。首次执行有一条账号子进程启动等待超时，该文件单独复跑 28 项通过，随后整库也通过。中途并行新增源码使架构清单过期，按已有命令刷新后完成验证。[最终整库回执](assets/2026-11-23-model-picker-columns/verify-refreshed.json)、[首次整库回执](assets/2026-11-23-model-picker-columns/verify.json)和[账号复核](assets/2026-11-23-model-picker-columns/account-seat-recheck.json)

初次 Electron 检查误用了原生旧业务夹具，模型目录刷新被其明确拒绝。改用已有工作区夹具后，修正了验收脚本在菜单退出动画结束前重新打开的竞争。两次失败与清理记录保留，测试脚本现会在入口检查工作区模式。[夹具限制记录](assets/2026-11-23-model-picker-columns/model-picker/failure-diagnostics.json)和[脚本退场记录](assets/2026-11-23-model-picker-columns/model-picker-workspace/failure-diagnostics.json)

## 正式包验收

统一候选版本为 `0.1.0 / 20261123220807`，4,186 个构建输入在打包前后保持一致，严格签名核验通过。三份生产文件与审查基线一致，三列布局资源已进入 ASAR，SHA-256 为 `9d227c454bcbc8244c1bdc7782ddd43e5338bfc1e0e33b37f4e7c45025fbbc7a`。[构建回执](assets/2026-11-23-model-picker-columns/delivery/build.json)和[候选核验](assets/2026-11-23-model-picker-columns/candidate-proof.json)

通过候选包的真实 executable 执行 `--model-picker`，26 项全部通过，结果记录 `packaged=true` 与工作区夹具。重新覆盖浅深色、500 像素窄窗、搜索、连续保存、重载恢复、来源隔离及等级不兼容。页面异常为零，401／403 错误来自预设的本地供应商测试，输入指纹保持一致。进程正常退出，临时业务数据与目录已清理。[正式包模型验收](assets/2026-11-23-model-picker-columns/packaged-model-picker/result.json)、[页面诊断](assets/2026-11-23-model-picker-columns/packaged-model-picker/renderer-diagnostics.json)、[输入指纹](assets/2026-11-23-model-picker-columns/packaged-model-picker/runner-inputs.json)和[清理回执](assets/2026-11-23-model-picker-columns/packaged-model-picker/fixture-cleanup.json)

统一交付的六套 Electron 共 90 项、导航 11 组及品牌色 6 组检查均通过。打包前整库验证最终为 1,772 项通过、10 项既有跳过，耗时 28.758 秒。前一次运行遇到子进程 PID 文件内容为空的测试竞争，原失败保留，随后单文件和整库复跑通过。[最终整库回执](assets/2026-11-23-model-picker-columns/delivery/verify-final-unified-recheck.json)、[前次回执](assets/2026-11-23-model-picker-columns/delivery/verify-final-unified.json)和[统一交付报告](2026-11-23-translation-toggle-state.md)

安装后独立检查正式应用的 ASAR、构建号和严格签名，均与已测候选一致，三列资源与审查基线匹配。安装前后 362 条消息、161 项分工以及配置、知识库和附件摘要一致。主进程与原生宿主正常运行，无调试参数。[安装版核验](assets/2026-11-23-model-picker-columns/installed-proof.json)和[安装与数据核对回执](assets/2026-11-23-model-picker-columns/delivery/installation.json)

## 自行复核

在已安装仓库依赖、Electron 与原生调试宿主的 macOS 环境，从仓库根目录执行。两个 smoke 分别运行并清理各自的隔离窗口和数据。

```sh
node node_modules/vitest/vitest.mjs run --config apps/desktop-client/renderer/model-access.vitest.config.ts
npm run build -w @dravion/desktop-client
DRAVION_WORKSPACE_FIXTURE=1 DRAVION_SMOKE_OUTPUT=docs/reports/assets/2026-11-23-model-picker-columns/recheck-model node apps/desktop-client/scripts/smoke-electron.mjs --model-picker
DRAVION_WORKSPACE_FIXTURE=1 DRAVION_SMOKE_OUTPUT=docs/reports/assets/2026-11-23-model-picker-columns/recheck-composer node apps/desktop-client/scripts/smoke-electron.mjs --composer-controls
```

## 实现与追溯

布局和校验位于 `apps/desktop-client/renderer/SourceModelMenu.tsx` 与 `model-sources.css`。上游 `ModelPicker.tsx` 调整尺寸及保存后的关闭行为，原菜单定位、权限确认和保存队列继续复用。原始来源及本轮修改已登记。[需求记录](../requirements.md#model-picker-columns-20261123)、[来源记录](../source-provenance.md)、[阶段记录](../milestones/D-desktop-client.md#model-picker-columns-20261123)和[上游补丁](../../third_party/openmausbot-ui/DRAVION-PATCHES.md)
