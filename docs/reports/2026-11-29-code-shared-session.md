# Code 模式复用现有会话

Code 模式继续使用 Dravion 当前聊天，不再自动下载 Codex、Claude 编辑器扩展。现有会话的账号来源、模型、历史和草稿随布局一起保留，右侧可以继续聊天；新 App 的隐藏验收通过。

## 做完了什么

之前把“默认可用”理解成安装独立的 VS Code 官方扩展，这与用户需要的共享会话不一致。本轮删除默认扩展清单、后台下载、成功记录写入、重试命令和安装提示，沿用已有的原生会话停靠能力，没有新增账号系统或模型执行器。

Code 编辑器、文件搜索、外部修改实时显示、主题和手动扩展管理保持可用。Dravion 工作台桥随 App 提供，不需要从市场下载 Codex 或 Claude 扩展才能使用原有聊天。

此前试装到用户项目的第三方扩展仍保留，由原生扩展管理器管理。本轮没有卸载它们、迁移登录凭据或重启用户前台 App；试装过程保存在[历史记录](2026-11-29-code-default-codex.md)。

## 验证范围与未通过项

运行验收覆盖本机 macOS ARM64 的原生 Codex 合成会话：通过真实 Electron 窗口、生产 RPC 和 journal，执行两轮本地 scripted CLI 回复。它证明布局切换、续聊与保存链路，不能证明真实账号鉴权、在线模型可用性或 Claude 实发；本轮没有发送真实模型请求，不需要用户补充账号操作。

整仓增量门禁有 27／54 项失败，涉及已有迁移的静态规则、未跟踪资产、本地化、参数长度 E2BIG 和全量关联测试 60 秒超时。因此不能宣称整个仓库验收全绿；本轮定向检查、分批验证、构建和共享会话运行验收均通过，没有扩大范围处理其他会话的迁移工作。

首次完整验证遇到并发修改中的消息用量类型错误；同一文件随后更新，复查及最终完整验证通过，本轮未修改该文件。两次初始隐藏验收分别停在已退役的来源限制字段和旧模型菜单标题，按当前接口修正测试后通过，原失败证据保留。

## 证据

所有验收回执与截图保存在本报告同名资产目录。以下成功记录来自纠正后的共享会话构建，没有引用先前试装版本的成功结果替代当前验证。

| 检查 | 结果与证据 |
| --- | --- |
| 仓库规定验证 | 类型、导入边界通过；249 个测试文件、1,420 项测试通过，每个测试进程最多 60 秒。[完整回执](assets/2026-11-29-code-shared-session/verification/migration-final/result.json) |
| 定向检查 | 会话管理、命令边界、所有权 17 项通过；安装器超时回归 1 项通过。[会话测试](assets/2026-11-29-code-shared-session/verification/target-tests.txt)、[安装器测试](assets/2026-11-29-code-shared-session/verification/extension-cli-test.txt) |
| 定向静态检查 | 产品代码与验收脚本 lint、格式通过。[lint](assets/2026-11-29-code-shared-session/verification/lint-final.txt)、[脚本 lint](assets/2026-11-29-code-shared-session/verification/validation-script-check.txt)、[格式](assets/2026-11-29-code-shared-session/verification/format-final.txt) |
| 开发版隐藏验收 | 原会话、输入框实例、React owner、portal、草稿和续聊保持；主题、文件监测通过。[回执](assets/2026-11-29-code-shared-session/app-current-ui/code-themes-electron-result.json) |
| 独立 App 隐藏验收 | 同一场景再次通过；新环境仅有内置 Dravion 桥和本地合成主题，没有官方 Agent 扩展、自动下载缓存或成功记录。[回执](assets/2026-11-29-code-shared-session/packaged-app/code-themes-electron-result.json) |
| 打包检查 | 名称、图标、ARM64、深度签名通过；1,339 个 renderer 资源、468 个 main 文件和 1 个 preload 与构建一致。[回执](assets/2026-11-29-code-shared-session/package-result.json) |
| 整仓增量门禁 | 27／54 项失败，完整原因保留。[失败记录](assets/2026-11-29-code-shared-session/verification/changed-gate.txt) |

隐藏窗口截图展示真实界面与合成回复。两个成功场景都记录窗口始终隐藏、测试 profile 已删除、观察到的本次进程已退出，没有关闭用户日常窗口。

![Code 模式中原会话的第二轮本地测试回复](assets/2026-11-29-code-shared-session/packaged-app/03-right-dock-scripted-reply.png)

![原会话草稿与编辑器中的外部文件修改](assets/2026-11-29-code-shared-session/packaged-app/04-external-file-update.png)

新包位于 `.dravion/code-shared-session/package/mac-arm64/Dravion.app`，版本为 `1.4.214-local.20261129.code-shared-session`，仅作本机签名，没有公开发布或公证。App 二进制随构建目录清理，验收证据永久保存在本报告资产目录。

构建命令见[Electron 构建](assets/2026-11-29-code-shared-session/verification/build-delivery.txt)、[Web 资源投影](assets/2026-11-29-code-shared-session/verification/web-projection.txt)和[打包回执](assets/2026-11-29-code-shared-session/verification/package-build.txt)。`app.asar` SHA256 为 `70f6d4bb714cf30131d3ebbc8b567fdf50adc078224c26e1a4a483ea3e8b743e`。

## 自己复核

在本仓库、依赖和本机 App 仍存在的前提下，可以用下面的既有脚本复核。隐藏测试自动创建隔离 HOME/profile，不使用个人账号；最后一个目录必须尚不存在，测试结束会关闭本次窗口和进程。macOS 需要允许本机 Electron 和回环端口。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-29-code-shared-session/run-check.py --name review-shared-session --timeout 420 -- node_modules/.bin/tsx docs/reports/assets/2026-11-28-code-themes-conversations/verify-code-themes-electron.ts .dravion/code-shared-session/package/mac-arm64/Dravion.app /private/tmp/dravion-code-shared-session-review
```

手动复核时，在已有聊天输入一段草稿，点击 Code 模式，确认右侧仍是同一聊天和模型；切回 Dravion 后检查草稿仍在。进入 Code 的操作无需安装官方 Agent 扩展。

## 参考

需求依据是 [R97 共享会话](../requirements.md#r97-code-shared-session-20261129)，决策见 [ADR-077](../decisions.md#adr-077)，阶段完成记录见 [OT](../milestones/OT-desktop.md#code-shared-session-20261129)，来源见[复用登记](../source-provenance.md#code-shared-session-20261129)。

共享会话继续使用 `src/renderer/src/components/code-mode/CodeConversationPanel.tsx`、`code-conversation-dock.ts` 和 `code-conversation-ownership.ts`。删除默认安装的主要入口是 `src/main/code-workbench/code-server-session.ts`、`src/shared/code-workbench/code-server-api.ts` 与 `src/renderer/src/components/code-mode/CodeModeHost.tsx`。

修改前后快照差异见[源码记录](assets/2026-11-29-code-shared-session/source-changes.diff)及[文件校验](assets/2026-11-29-code-shared-session/source-changes.json)。工作区存在其他会话改动；快照中的消息用量本地化项来自并发修改，已保留，不归为本轮实现。未提交、未推送，分支仍为 `desktop/scheduler-visuals`。
