# OT 询问卡片响应与输入样式修复

日期：2026-12-03。范围：R97 桌面询问卡片；用户确认 Codex、Claude 的输入、点选与提交均会卡顿。

## 1. 一句话结论

已修复终端询问回答中的固定秒级等待，并消除零等待被误判为发送成功的队列问题。输入框保留一条焦点边界，次要文字使用统一字号。输入时数秒停顿仍未复现，不能认定全部卡顿已经解决；本轮完成源码和构建，未安装或重启用户的桌面应用。

## 2. 做完了什么

**提交更快。** 原先每一组按键都等待一秒，最后再等半秒。现在选择和切换按键间隔为 50 毫秒，粘贴后的回车仍保留 500 毫秒防丢字等待，最后一次传输确认到达后立即完成。继续复用原有 Claude、Codex 按键生成器与投递确认，不合并控制按键，不重放未知结果。

**确认和取消保持可靠。** 队列的估算时长不再决定发送成功；前一个回答得到确认后才释放后续发送。取消后迟到的确认不能覆盖取消结果。卡片用显式“已启动”结果控制忙碌状态，确认前禁止重复发送，拒绝后保留输入供重试；停止会话的二次 Escape 保留原有独立间隔。

**输入更清晰。** 保留工作区已有的紧凑布局、语音按钮和发送按钮，在此基础上明确移除 textarea 自身边框、阴影与焦点环，焦点由外框的一条边界表示。次要选项描述改用 `text-xs`，正文和输入继续跟随聊天字号。静态问题内容增加 memo 边界，避免输入时重复进入问题渲染。

## 3. 没做完什么

输入过程中数秒停顿尚未在独立组件中复现。本机连续输入 69 次的反馈中位数约 1.6 毫秒，95 分位约 14.6 毫秒；修改前也在一帧内，因此不能把这组数据宣称为修复了完整桌面会话的所有输入卡顿。尚无真实账号长会话、远程主机或 Windows/Linux 的端到端结果。

真实 Claude TUI 的隔离验证未进入询问界面：bare 模式不提供 `AskUserQuestion`，完整模式在首启访问 `api.anthropic.com` 时因隔离网络报 `ENOTFOUND`。因此，50 毫秒按键间隔只有发送链路证据，尚未通过真实 TUI 兼容性验证；需要在可进入询问界面的隔离会话中补验。本轮未访问真实账号，也未放开外部网络。

整仓门禁在 `git merge-base origin/main HEAD` 失败，未进入实际检查；Web 类型检查被本轮未修改的 `NativeChatPaneHeader.fixture.tsx` 三处 TS2739 阻塞，缺少 `truncated` 与 `target`。没有修改基线或绕开检查，生产构建与本轮文件 lint 已通过。现有分支基线和该夹具补齐后可重跑文末命令。

## 4. 证据

### 发送基准与状态机

下表运行真实按键构造器、发送器和队列，只将传输边界替换为受控确认，使用合成答案，不打开用户会话。它衡量终端问答路径加入的等待，不包含模型生成耗时，也不证明 TUI 已完成重绘。结构化问答使用另一条既有主机请求路径，不适用这组计时。

| 场景 | 修复前 | 修复后 |
| --- | ---: | ---: |
| Claude 单选 | 502.53 ms | 0.96 ms |
| Claude 自由输入 | 2503.97 ms | 552.43 ms |
| Claude 多选三项 | 4506.90 ms | 203.12 ms |
| Codex 第三项与备注 | 4505.36 ms | 652.54 ms |
| 同上，每步确认额外 50 ms | 4772.72 ms | 905.84 ms |

七项投递检查通过，覆盖确认前保持 pending、零估算仍等待确认、首步与中途拒绝、确认丢失、等待确认时取消、步骤间取消。旧源码会明确失败于零估算提前完成检查。队列另有四项真实状态机测试通过，覆盖串行、首次结果不可覆写与取消隔离；修复前为三失败、一通过。

[复核脚本](assets/2026-12-03-question-card-response/verify-delivery.mjs)、[修改前回执](assets/2026-12-03-question-card-response/delivery-before.json)、[修改后回执](assets/2026-12-03-question-card-response/delivery-after.json)、[队列测试](../../src/renderer/src/components/native-chat/session/terminal/send/native-chat-pty-send-queue.test.ts)及[测试回执](assets/2026-12-03-question-card-response/tests.txt)、[修改前源码](assets/2026-12-03-question-card-response/before/)、[发送链路差异](assets/2026-12-03-question-card-response/transport-changes.patch)。

### 真实终端验证的限制

使用 Claude Code 2.1.335、真实 PTY 和仅监听本机的合成服务，未调用真实模型。bare 模式返回工具不可用；完整模式在首启网络检查时退出，本机服务收到零次请求，两次均未形成有效问答。完整模式的文件读取屏障检查通过。两次试验的终端、监听端口和临时目录均已清理，进程不存在。

[隔离脚本](assets/2026-12-03-question-card-response/verify-claude-tui.mjs) · [bare 回执](assets/2026-12-03-question-card-response/claude-tui-bare.json)及[最终屏幕](assets/2026-12-03-question-card-response/claude-tui-bare-final-screen.txt) · [完整模式回执](assets/2026-12-03-question-card-response/claude-tui-full.json)及[最终屏幕](assets/2026-12-03-question-card-response/claude-tui-full-final-screen.txt)

### 输入与界面

使用真实卡片组件、隐藏 Chromium、固定 1000 × 850 视口；夹具宽度覆盖 400、560、720、860 像素，包含明暗主题、换行、多行和 20px 聊天字号。验证末尾中文字符不会丢失、中文候选确认 Enter 不提交、选项和附言共同提交，以及拒绝后可重试、确认后才收起。最终页面异常为零，本轮浏览器及本轮启动的夹具服务均已关闭。

计算样式确认 textarea 边框为 0、outline 为 none，外框只有 1px 边界。截图证明组件呈现与交互，不代表完整 Electron IPC 验证。[脚本](assets/2026-12-03-question-card-response/verify-card.mjs) · [交互与耗时回执](assets/2026-12-03-question-card-response/after-ui.json)

![浅色询问输入框](assets/2026-12-03-question-card-response/after-light.png)

![深色询问输入框](assets/2026-12-03-question-card-response/after-dark.png)

![窄窗口的长回答](assets/2026-12-03-question-card-response/after-wrapped.png)

### 构建与检查

Node 24.22.3、pnpm 12.18.0 下，最终 main、preload、renderer 生产构建成功，preload 合约与 renderer 启动图检查通过，启动图包含 451 个 chunk、11617.3 KB 压缩前的最小化代码。Web 类型与整仓门禁的限制单独保留失败回执。[构建摘要](assets/2026-12-03-question-card-response/build-summary.txt) · [格式](assets/2026-12-03-question-card-response/format.txt) · [lint 执行摘要](assets/2026-12-03-question-card-response/lint.txt) · [Web 类型](assets/2026-12-03-question-card-response/typecheck-web.txt) · [最终门禁](assets/2026-12-03-question-card-response/gate.txt)

## 6. 怎么自己复核

在安装好项目依赖的仓库执行下列命令。界面脚本还需要本机 Chrome 与本地监听权限；它只访问本机夹具，不访问真实账号。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
export TAVRO_BACKGROUND_LAUNCH=1
evidence=docs/reports/assets/2026-12-03-question-card-response
timeout 60 node "$evidence/verify-delivery.mjs"
timeout 60 pnpm test src/renderer/src/components/native-chat/session/terminal/send/native-chat-pty-send-queue.test.ts --maxWorkers=2
timeout 900 node "$evidence/verify-card.mjs" after
timeout 900 pnpm check:changed
```

修改前代码保存在同目录的 `before/`。给发送脚本传 `--source-root "$evidence/before" --output /tmp/question-card-before.json` 可复现旧行为；零估算检查预期失败，退出码为 1。当前成功路径和旧失败路径都有真实字节与源码哈希记录。

## 7. 参考

本轮延续仓内 Orca MIT 组件、按键构造器、投递队列和设计令牌，没有引入新的运行时依赖或第二套问答协议。

- [R97 需求](../requirements.md#r97-question-card-response-20261203)。
- [OT 完成记录](../milestones/OT-desktop.md#question-card-response-20261203)。
- [源码来源登记](../source-provenance.md#question-card-response-20261203)与[源文件哈希](assets/2026-12-03-question-card-response/transport-sources.json)。

本轮未提交、推送或安装，保留已有 `desktop/scheduler-visuals` 分支及其他会话改动。
