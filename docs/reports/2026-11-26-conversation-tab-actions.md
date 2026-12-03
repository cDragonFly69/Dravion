# 会话标签操作与逐项验收

日期：2026-11-26。范围：R18、R28、R66、R82、R96 的会话标签交互。

## 一句话结论

参考图中的会话标签操作已实现并安装，右键顶部标签即可使用。各项操作在源码窗口、签名候选包和正式安装版均逐项验证通过；历史和配置保持原样。

## 做完了什么

顶部标签支持右键和 Shift+F10 打开紧凑菜单，保留原 Bot 图标。菜单复用现有字体、颜色和弹层组件，浅深色及窄窗口均可操作。

| 操作 | 实际行为 | 验证结果 |
| --- | --- | --- |
| 将标签页移至拆分 | 在右侧独立聊天；主区域先完成切换，关闭拆分后恢复来源标签与颜色 | 后台标签、当前标签、返回及失败恢复均通过 |
| 使用终端代理继续 | 从匹配的 Codex／Claude 原生记录创建独立终端分支，沿用原账号、目录和权限 | 真实 PTY 创建、输入、复用、关闭通过；账号和参数校验通过 |
| 固定／取消固定 | 与历史列表使用同一固定状态，固定项排前且受关闭保护 | 两个方向均实际点击通过 |
| 复制标签页 ID | 复制目标会话的真实线程 ID | 系统剪贴板读回一致；失败不会显示成功 |
| 关闭 | 关闭目标标签，保留历史、草稿和后台任务；保留最后一个标签 | 菜单、Command+W、中键及键盘通过 |
| 关闭其他 | 仅关闭当前 Bot／群的其他未固定标签 | 固定保护、归属隔离、切换失败保留通过 |
| 更改标题 | 修改右键目标，历史列表同步；Command+R 可快速打开 | 保存、取消、409 失败保留输入、中文输入法通过 |
| 标签颜色 | 默认及九种颜色，轻背景和细色条标识 | 十个圆点逐一点击，重载后保留 |

会话切换失败时，来源标签及其颜色保留，后续手动切换不会执行先前的拆分请求。Bot 与群即使出现相同 ID，操作仍按所属类型隔离。文件标签继续使用既有预览行为。

## 能力边界

终端继续只支持 macOS 中已接入账号、已有匹配原生记录的 Codex／Claude 会话。普通 API 会话、无原生记录、原调用尚未结束、账号身份变化或 CLI 缺少必要参数时，菜单提供具体原因，不会用空终端表示恢复成功。

终端创建独立分支；新消息保存在终端和原生 CLI，不回写原 Dravion 会话。测试使用合成账号和合成代理验证真实终端链路，没有向真实付费模型发送测试消息；不把这项证据等同于真实账号的模型回答验证。

## 证据

最终代码的界面回归共 831 项通过，其中标签专项 37 项；终端宿主 6 项、原生服务 10 项通过。全仓边界、许可、架构、类型检查通过，测试 2,073 项通过、1 项既有跳过。全仓验证早于最后的同 ID 群聊修正，该修正由后续界面回归、类型检查和最终包内验收覆盖。

- [界面回归结果](assets/2026-11-26-conversation-tab-actions/ui-all-final.txt)、[终端宿主结果](assets/2026-11-26-conversation-tab-actions/host-verified.txt)、[原生服务结果](assets/2026-11-26-conversation-tab-actions/native-tests-final.txt)。
- [全仓检查回执](assets/2026-11-26-conversation-tab-actions/repository/verification.json)。四组测试分别用时 13.594、8.824、18.864、15.996 秒，每组硬超时 60 秒。
- [源码窗口逐项回执](assets/2026-11-26-conversation-tab-actions/window/result.json)、[原有会话功能回归](assets/2026-11-26-conversation-tab-actions/tabs-regression/result.json)、[窗口几何记录](assets/2026-11-26-conversation-tab-actions/window/tab-actions-geometry.json)。窗口正常退出，临时业务数据和本轮终端进程已清理。

最终签名候选包构建号为 `20261126141101`，4,380 个构建输入前后一致，严格签名检查通过。[构建回执](assets/2026-11-26-conversation-tab-actions/package-final/build.json)记录完整摘要和命令。首份候选因补入最终修正而被指纹检查拒绝，未用于安装。

[候选包验收](assets/2026-11-26-conversation-tab-actions/candidate/bundle-verification.json)用时 33.559 秒，[安装版验收](assets/2026-11-26-conversation-tab-actions/installed/bundle-verification.json)用时 22.742 秒，均在 60 秒硬超时内通过。两次测试前后构建号、ASAR 与原生宿主摘要完全一致；[安装版逐项清单](assets/2026-11-26-conversation-tab-actions/installed/result.json)和[清理回执](assets/2026-11-26-conversation-tab-actions/installed/fixture-cleanup.json)可直接复核。

已安装到 `/Applications/Dravion.app`，正式主进程和原生宿主均正常启动，未带调试参数。[保护安装记录](assets/2026-11-26-conversation-tab-actions/installation.json)确认 392 条历史消息、176 项分配及配置、知识库、附件摘要前后一致；安装器没有写入业务数据，旧版保留在废纸篓备份目录，未清空废纸篓。

[最终核对](assets/2026-11-26-conversation-tab-actions/final-audit.json)再次确认源码与安装包一致、安装版测试未改变正式数据，两个验收实例的临时目录、进程和调试端口均已清理。被拒绝的候选副本已删除，旧版备份保留。

这些截图来自真实 Electron 窗口和隔离宿主。菜单宽 288 像素，在 1280 与 760 像素窗口均未越界；减少动态效果时菜单动画关闭。

![安装版浅色会话标签菜单](assets/2026-11-26-conversation-tab-actions/installed/tab-actions-light.png)

![安装版深色窄窗口菜单](assets/2026-11-26-conversation-tab-actions/installed/tab-actions-深色-760.png)

![安装版右侧独立会话拆分](assets/2026-11-26-conversation-tab-actions/installed/tab-actions-split.png)

## 用户怎么复核

安装版打开任意 Bot 的两个会话，右键顶部标签，依次选择各项。固定后关闭按钮隐藏，切换到其他 Bot 只显示该 Bot 的会话；改名和颜色重启后保留。终端入口需要前述原生记录条件，创建分支本身不发送模型消息。

维护者可在已安装仓库依赖、已构建 macOS 原生宿主的环境中运行以下命令。最后一条启动隔离窗口，不读取正式聊天数据，结束后自动清理。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run test:notices --workspace @dravion/desktop-client -- renderer/conversation-tabs.test.tsx
npm test --workspace @dravion/desktop-client -- test/workspace-terminal-continuation.test.ts
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' DRAVION_SMOKE_OUTPUT='/tmp/dravion-tab-actions-check' node apps/desktop-client/scripts/smoke-electron.mjs --conversation-tab-actions
```

## 参考

需求见[会话标签操作菜单](../requirements.md#conversation-tab-actions-20261126)，阶段完成记录见[通用桌面阶段](../milestones/U-universal-desktop.md#conversation-tab-actions-20261126)，来源登记见[源码复用记录](../source-provenance.md)。

界面入口为 `apps/desktop-client/renderer/conversation-tabs.tsx`、`conversation-tab-menu.tsx` 和 `conversation-task.ts`；终端恢复校验在 `apps/desktop-client/host/workspace-terminal-continuation.ts`，原生启动复用 `platforms/desktop/Sources/Relay/DesktopBridge/RelayDesktopTerminals.swift`。逐项窗口脚本为 `apps/desktop-client/scripts/smoke-conversation-tab-actions.mjs`。

工作保留在当前分支，未提交或推送，保留共享工作区既有改动。
