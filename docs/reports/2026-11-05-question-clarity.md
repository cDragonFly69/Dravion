# R49 问题背景与醒目回答弹窗

日期：2026-11-05

范围：D／FE 的问题说明、回答入口与草稿；同时补查原 R48 拖动任务。

## 1. 一句话结论

回答弹窗已重做并通过真实浅色、深色窗口检查，现在能看见为什么需要决定、各选项的影响和回答交给谁。暂时关闭后可以继续编辑草稿。日常应用已在空闲时更新，测试窗口已关闭；原小组件的真实鼠标拖动仍未验收。

## 2. 做完了什么

这次同时处理了问题内容难懂和回答入口不显眼两件事。

**先交代背景。** 问题先展示当前进度和需要决定的原因，每个选项下面保留影响说明。Codex 与 Claude 的提问共用解析，多个问题也保留各自说明。旧记录没有这些字段时，只展示已有子任务或任务目标。

**突出回答位置。** 新问题居中弹出，使用更大的标题、暖色边缘和背景遮罩。点击背景不会误关；点“稍后”或按 Esc 可以关闭，工作台、会话和任务群仍保留“回答问题”入口。

**回答可以慢慢补。** 点击选项只填写草稿；“问题不清楚，请员工解释”也先填写澄清请求，确认后才发送。草稿按任务和问题保存在应用内存里，关闭弹窗不丢失。回答仍经原调度器校验并继续原任务。

**输入落在正确位置。** 问题正文只创建一个回答框，弹窗打开时背景页面不接收输入。真实窗口验证了初次聚焦、重开后编辑、粘贴、Esc 和“稍后”；原图中的测试问题现已明确标为“界面预览数据，无需你处理”。

## 3. 没做完什么

本次问题界面的验收已经完成，以下限制分别属于原拖动任务和既有测试环境。

**真实鼠标拖动。** 已通过辅助功能移动到四边并展开，但拖动工具仍报 `windowNotFoundAtPosition((1658.0, 533.0))`，不能据此证明鼠标投递成功。多屏、实体刘海和拖动位置的真实重启恢复也未完成现场验证，需要在相应硬件上按原报告步骤检查。Mac 已解锁，锁屏不再是当前阻碍。

**默认并发测试的超时。** 最终代码的两次默认全量运行，先后出现 Codex CLI 只读阶段、WorkBuddy 读取中断夹具超时。Codex 用例单独运行通过，全部原生用例串行运行也通过；并发超时根因尚未定位。本次没有修改这些测试或放宽超时，用户无需调整应用设置。

另一个会话正在更新小组件的边缘收起样式。本报告的构建、截图和测试固定到下述版本；后来新增的样式和测试不计入本轮验收，具体文件已列入验证记录。

## 4. 证据

### 自动验证

最终针对性测试通过 34 项，覆盖问题兼容、解析与说明保留、脱敏、原会话续接及 21 项组件测试。最终串行原生全量通过 393 项，命令耗时 39.231 秒，进程组硬上限为 60 秒。

```text
swift test --skip-build --no-parallel
Test run with 14 tests in 1 suite passed after 0.015 seconds.
Test run with 36 tests in 6 suites passed after 0.756 seconds.
Test run with 343 tests in 30 suites passed after 36.462 seconds.
```

根目录 `npm run verify` 已通过 231 项测试，以及边界、类型和 36 项来源许可检查。两次默认全量失败、单独复核和最终串行结果均保存在 [验证记录](assets/2026-11-05-question-clarity/verification.json) 与 [结论和界面原文摘录](assets/2026-11-05-question-clarity/verification.txt)。完整临时日志在 `platforms/desktop/.build/question-clarity/`，随构建目录清理。

### 签名包与运行

本轮签名包为 `platforms/desktop/release/Dravion.app`，版本 1.1.0，构建号 `20261105144328`。严格签名校验和主应用、Widget 的属性列表检查均通过，主程序 SHA-256 为：

```text
6fa69ffb9545891e555dcafb53260105b2bf6e9adea6505528d551170b562948
```

隔离窗口使用该发行包的副本，仅修改测试应用标识、移除 URL 注册和 Widget，并重新签名；使用没有模型调用能力的夹具。最终两次测试 PID 为 92761、99181，均正常退出。日常旧 PID 43947 已退出，本轮启动新版 PID 5840，并返回原来的连接器设置页，见 [运行记录](assets/2026-11-05-question-clarity/runtime.json)。没有回答或恢复任何业务任务。

### 修改前后

以下原图由用户提供，展示的是缺少说明的旧测试问题。

![修改前的问题卡](assets/2026-11-05-question-clarity/before-question.png)

下面是真实窗口中重新打开的回答弹窗，草稿仍在，背景和选项影响可见；内容为明确标记的测试数据。

![真实浅色窗口，重新打开后保留回答](assets/2026-11-05-question-clarity/window-light-reopened.png)

深色实机效果见 [深色弹窗](assets/2026-11-05-question-clarity/window-dark-question.png)。另有 8 张生产视图离屏图，覆盖浅深色、大／小窗口、固定入口与旧问题；它们用于布局检查，不证明键盘和鼠标操作。代表图为 [小窗口](assets/2026-11-05-question-clarity/light-dialog-small.png) 和 [旧问题](assets/2026-11-05-question-clarity/light-legacy-question.png)。

共保存 1 张用户原图、9 张真实窗口图、8 张离屏图。逐张性质、尺寸、构建号和 SHA-256 见 [截图清单](assets/2026-11-05-question-clarity/screenshots.json)。四边浮层截图证明辅助功能移动后的显示，其中 [底部展开](assets/2026-11-05-question-clarity/window-light-notch-bottom.png) 向上显示内容；这些图片不作为真实拖动证据。

## 6. 怎么自己复核

前置条件是 macOS、项目要求的 Xcode／Swift 工具链和已安装的 Node 依赖。下面是本轮成功的原生全量运行方式，保留 60 秒进程组上限；重新打包还需要 sidecars 和项目要求的签名证书。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
swift build --build-tests
python3 - <<'PY'
import os, signal, subprocess
p = subprocess.Popen(['swift', 'test', '--skip-build', '--no-parallel'], start_new_session=True)
try:
    code = p.wait(timeout=60)
except subprocess.TimeoutExpired:
    os.killpg(p.pid, signal.SIGKILL)
    p.wait()
    raise SystemExit('原生测试超过 60 秒')
raise SystemExit(code)
PY
python3 Scripts/bundle.py
```

在有待回答问题的任务中，打开“回答问题”，检查背景和选项说明。选一项或填写回答，点“稍后”后重新打开，核对草稿；只有点“发送回答并继续”或按 Cmd+Return 才提交。未发送草稿只保存在应用内存中，不承诺退出应用后恢复。

## 7. 参考

需求、阶段记录和实现入口如下，便于从功能说明追溯到代码。

- [R49 需求](../requirements.md)、[D 完成记录](../milestones/D-desktop-client.md#2026-11-05r49-问题背景与醒目回答弹窗)、[FE 完成记录](../milestones/E-frontend-integration.md#2026-11-05r49-问题背景与醒目回答弹窗)
- [回答卡片](../../platforms/desktop/Sources/Relay/RelayQuestionCard.swift)、[提问解析](../../platforms/desktop/Sources/RelayCore/Connectors.swift)、[实现边界](../../platforms/desktop/IMPLEMENTATION.md#问题背景与回答弹窗r492026-11-05)
- [来源登记](../source-provenance.md)、[原拖动任务报告](2026-11-05-notch-drag-snap.md)

改动保留在已有 `desktop/scheduler-visuals` 分支，未提交、未推送；同期 WorkBuddy 和小组件样式改动继续保留。
