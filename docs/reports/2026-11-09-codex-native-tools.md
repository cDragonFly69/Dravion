# Codex 原生工具复用与子 agent 事件接入

日期：2026-11-09（Asia/Shanghai）
范围：G2、G3、R18、R26、R71；本机 Codex 接入与执行过程。

## 1. 一句话结论

Codex 的开源运行内核和原生子 agent 可以被 Dravion 复用，现有连接已经使用这一内核。本次补齐了被过滤的子 agent 过程事件及状态解释；代码已构建，针对性验证通过。原生全量回归仍有超时，本轮没有安装或将真实模型调用标为验收通过。

## 2. 做完了什么

**核对可复用边界。** 官方公开了 Codex CLI、App Server、SDK，以及独立的技能和插件仓库；`openai/codex` 根许可证是 Apache-2.0。模型服务、云端能力和宿主附加工具需分别核对，不能从一个工具在 Codex 聊天里出现，推断它已经开源或有可移植接口。

| 能力 | 本次核对结果 | Dravion 接法 |
| --- | --- | --- |
| Codex 原生运行内核 | CLI、App Server、SDK 有公开源码 | 继续使用现有 `RelayProviders` 与 `RelayCodexConnector` |
| 原生子 agent | 本机 0.167.0 的 `multi_agent` 已启用；公开源码含协作调用事件 | 运行仍由 Codex 管理，本次补齐过程接收 |
| 自有工具 | Codex 支持 MCP；App Server 另有实验性动态工具接口 | 沿用现有逐调用 MCP 注入与授权，不额外开一套运行时 |
| 桌面与云服务附加工具 | 开源清单不能证明所有宿主工具均可搬入 | 只按各自公开协议接入，不读取私有客户端数据冒充集成 |

**子 agent 过程可见。** `platforms/desktop/Sources/RelayCore/CodexConnector.swift` 现在接收 `collabAgentToolCall` 和 `subAgentActivity`。创建、发送指令、恢复、等待、关闭、中断和状态读取进入原有工具事件通道，继续按父线程、父轮次过滤与去重。

**完成含义准确。** `platforms/desktop/Sources/RelayCore/Workforce/WorkforceProgress.swift` 同时解释 App Server 与 CLI 的字段格式。等待调用结束、子 agent 返回结果、主轮次结束分别表达；缺少任一目标子 agent 状态时不宣称结果齐全。子 agent 错误、中断不会被成功结束的协调调用盖住，进度摘要不显示子任务提示词或输出正文。

## 3. 未验证与范围限制

本轮使用本地协议替身与本机官方程序导出的协议验证，没有启动真实子 agent 或调用付费模型。因此不能宣称真实账户的子 agent 执行、其用量汇总、跨模型限制或取消传播已完成端到端验收。

普通会话原有“不要拆分或转派”提示仍保留；本次没有把普通聊天改为自动多 agent 分工，也未更改原生子 agent 配置。工具是否实际调用仍取决于客户端配置、模型能力及当前用户指令，过程接入不等于默认允许自动委派。

自有 App Server 与 CLI 仍按原规则关闭 apps、plugins 和未授权 MCP；浏览器及能力发现继续使用已有授权通道。共享桌面服务仍由其自身配置决定工具集合，没有在这里修改用户全局配置。

本轮没有构建发行包、安装、重启或部署，也未核验其他会话安装的日常应用是否包含此次修改。代码进入运行版须有另行允许发布的任务及对应构建证据。

## 4. 证据

验证摘要保存在 [长期验证记录](assets/2026-11-09-codex-native-tools/validation.md)，官方程序版本、特性状态及协议字段哈希保存在 [协议核对](assets/2026-11-09-codex-native-tools/protocol.json)。这些文件不含凭据、用户会话内容或配置正文。

`swift build --build-tests` 通过。针对性测试登记 41 项、3 个 suite，通过；覆盖新建及续接父轮次、重复和外来事件过滤、子回复不覆盖主回复、断连不能伪装成功、CLI 事件、部分结果及错误状态。`npm run verify` 的边界、许可、类型检查与 231 项测试通过。

同一工作区的并行修改已保留，调用接收通知与活动监测不列作本轮成果。最终针对当前源码重新构建通过（44.84 秒），41 项定向测试再次通过（7.431 秒）；验证前后 642 个 Swift 源码与测试文件哈希一致。

原生全量首轮出现 6 项超时，单独复核这 6 项全部通过；第二次全量仍有 6 项超时，其中 5 项重复，另 1 项换成其他调度用例。全量回归尚未通过，原因未定位，详细结果记录在验证文件中，不将单独通过当成全量通过。

## 5. 怎么自己复核

需要本机 Xcode、项目已解析的 Swift 依赖、Node.js 22+ 和已安装的根仓库依赖。以下原生脚本先构建，再对测试进程组施加 60 秒硬上限；所有验证使用测试数据。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
cd /Users/dragonfly/codeproject/Dravion
npm run verify
codex --disable apps --disable plugins features list
```

若需要逐项查协议，可运行 `codex app-server generate-json-schema --experimental --out /tmp/dravion-codex-schema`，检查 `v2/ItemCompletedNotification.json` 中的子 agent 类型；生成协议不会调用模型。

## 6. 参考

本次细化现有 G2、G3、R18、R26 和 R71，保持原运行权威；不声明 D 或 E 的其他阶段完成。阶段记录见 `docs/milestones/D-desktop-client.md` 的同日记录，来源登记见 `docs/source-provenance.md`。

官方资料于 2026-11-09 核对：

- 开源组件清单：`https://learn.chatgpt.com/docs/open-source`
- 内核集成说明：`https://developers.openai.com/blog/codex-as-a-platform`
- 子 agent：`https://learn.chatgpt.com/docs/agent-configuration/subagents`
- App Server：`https://learn.chatgpt.com/docs/app-server`
- MCP：`https://learn.chatgpt.com/docs/extend/mcp?surface=cli`
- 许可证：`https://github.com/openai/codex/blob/main/LICENSE`
- CLI 事件：`https://github.com/openai/codex/blob/main/codex-rs/exec/src/exec_events.rs`

当前分支保持 `desktop/scheduler-visuals`。在既有未提交修改之上做增量修改，没有提交、切分支、推送或部署。
