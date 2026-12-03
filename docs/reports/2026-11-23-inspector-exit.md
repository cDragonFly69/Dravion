# 运行详情退出交互修复

日期：2026-11-23。范围：R53／R65／R82 的桌面面板交互。

## 1. 一句话结论

运行详情现在可以点击右上角“返回聊天”或按 Esc 关闭，退出后继续编辑原来的草稿。代码与隔离窗口验证已完成，按用户最新安排交由统一流程打包安装，当前正式安装版是否包含修复以统一交付记录为准。

## 2. 做完了什么

截图中的小叉与固定侧栏开关重叠，点击同一位置可能打开另一块侧栏。现在打开运行详情时收起常驻右栏，并暂时隐藏其固定开关；关闭详情后恢复入口，两个面板继续使用原有状态。主界面和扩展共用同一可见性判断，失效员工选择、群聊与远程模式也不会出现判断分歧。

退出入口改为带文字的“返回聊天”按钮，显示 Esc 提示，点击区域高 36 像素。打开时聚焦该按钮，点击或按 Esc 后回到聊天输入框；当前会话、模型、消息、草稿和选区保持不变。

Esc 复用原侧栏的键盘规则，菜单和模态浮层先处理，输入法组词和已被处理的按键不会误关面板。浅深色沿用黑白主题；中文界面将标题与标签明确显示为“运行详情／运行记录／事件／原始记录”。

## 3. 已知限制与交付状态

本轮不单独打包或安装。用户已指定统一安装任务纳入各聊天的修改；[交接状态](assets/2026-11-23-inspector-exit/handoff.json)包含源码摘要与包内复验命令，不需要用户重复确认。

“事件／原始记录”沿用的读取接口目前真实返回 501。这属于已有数据入口未接入，本轮仅证明错误状态仍能退出，未模拟成功，也未把数据功能写为完成。[诊断记录](assets/2026-11-23-inspector-exit/verified-final/renderer-diagnostics.json)保留真实错误。Windows 和关闭窗口外框的布局未实测；当前宿主没有外框切换入口。

## 4. 证据

最终针对性测试共 49 项通过，覆盖原实时记录、统一退出、草稿与选区、面板互斥、焦点、Esc 优先级及可见性边界。[单元测试](assets/2026-11-23-inspector-exit/unit-tests-final.txt)、[类型检查](assets/2026-11-23-inspector-exit/typecheck-final.txt)与[构建输出](assets/2026-11-23-inspector-exit/build-final.txt)均已归档。

整仓验证按四组运行，每个进程组硬超时 60 秒，1,772 项通过、1 项既有跳过；边界、许可、架构库存、清理脚本和类型检查通过。[完整回执](assets/2026-11-23-inspector-exit/repository/verification.json)记录全部命令和结果。该轮早于最后的前端可见性提取；最后改动另经 49 项专项、类型检查、构建和实际窗口重验。

实际 Electron 窗口使用隔离数据、Workspace 权威和真实 Swift 宿主，未调用真实模型。三个标签、浅深色、640 像素窄窗、鼠标中心点命中、Esc 菜单优先和输入焦点通过；[结果](assets/2026-11-23-inspector-exit/verified-final/result.json)与[几何和限制](assets/2026-11-23-inspector-exit/verified-final/inspector-checks.json)可复核。截图来自实际开发构建，不是正式安装包。

![深色运行详情，右上角返回聊天入口](assets/2026-11-23-inspector-exit/verified-final/inspector-dark-run.png)

![浅色窄窗口下仍完整可见的返回入口](assets/2026-11-23-inspector-exit/verified-final/inspector-light-narrow.png)

第一次交互检查完成后，诊断脚本因中断请求的错误正文读取一直等待而触发超时。现将诊断读取限制为两秒，超时明确记录 `bodyReadError`，保留原 HTTP 错误；重跑完整通过。失败[回执](assets/2026-11-23-inspector-exit/development/timeout-cleanup.json)保留，不计作成功。

旧右栏综合脚本曾在并行输入框修改的窄窗断言中失败，涉及装饰边缘的一像素测量，[失败原文](assets/2026-11-23-inspector-exit/right-panel-regression/failure.txt)保留；该界面的后续修正与通过证据见[输入框整体优化报告](2026-11-23-composer-integrated-surface.md)。本轮退出专项不依赖该失败结果。

本次所有测试窗口、调试端口与临时目录已清理，见[最后一次清理](assets/2026-11-23-inspector-exit/verified-final/fixture-cleanup.json)及[最终复核](assets/2026-11-23-inspector-exit/final-review.json)。

## 5. 自行复核

在已安装仓库依赖的 macOS 工作区内，先运行以下命令。窗口验收需要已有原生宿主构建；统一打包后可改用交接文件中的包内命令。

```sh
cd /Users/dragonfly/codeproject/Dravion
npx vitest run --config apps/desktop-client/renderer/inspector.vitest.config.ts
npm run typecheck -w @dravion/desktop-client
npm run build -w @dravion/desktop-client
DRAVION_WORKSPACE_FIXTURE=1 \
DRAVION_NATIVE_HOST="$PWD/platforms/desktop/.build/out/Products/Release/DravionDesktopHost" \
DRAVION_SMOKE_OUTPUT=/tmp/dravion-inspector-recheck \
node apps/desktop-client/scripts/smoke-electron.mjs --inspector
```

## 6. 参考

实现使用 `third_party/openmausbot-ui/src/components/InspectorPanel.tsx`、共享 `src/hooks/use-panel-escape.ts` 及 `apps/desktop-client/renderer/DravionExtension.tsx`、`right-panel.tsx`。原始许可与摘要保留在来源清单，未新增运行依赖。

完整完成记录见 [U 阶段](../milestones/U-universal-desktop.md#inspector-exit-20261123)，状态协调补充见 [ADR-075](../decisions.md#adr-075)，来源见[源码登记](../source-provenance.md)。本轮没有提交、推送、替换正式应用或修改真实用户数据。
