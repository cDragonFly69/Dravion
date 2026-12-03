# Pi 原生 Super-agent 接入报告

日期：2026-11-12
范围：R85／R86、ADR-064、U 阶段第 23 节
结论：Pi 已作为安装版 Bot 的主 Agent，真实 DeepSeek 对话、写文件、会话续接、route_work、主机隔离、连接检测和可见工具轨迹均已验证；外部凭据默认来自本机 CC Switch。

## 1. 一句话结论

安装版 Dravion 已把 Bot 迁移到 Pi 1.5.2，Pi 可以真实读写文件、运行工具、保留 native session，并通过 Dravion 的 `route_work` 调度员工。聊天里已经能展开看到工具名称、输入、输出和完成状态。宿主现在用 macOS Seatbelt 把 Pi 与子命令限制在授权目录内。Pi 不再要求另存一份 Key：默认只读 CC Switch 当前 Codex 服务商，地址、模型和密钥在调用前现读。

## 2. 做完了什么

**Pi 成为 Bot 的主 Agent。** 本次升级把已有 Bot 员工的非 Pi 选择一次性改为 `Pi · Bot`，写入迁移标记；以后用户手动选择其他员工时不会被再次覆盖。Pi 的根调用使用可写执行轮，简单任务自己完成，复杂任务通过现有 `route_work` 分工。实现位于 `platforms/desktop/Sources/RelayCore/PiAgent.swift` 和 `platforms/desktop/Sources/RelayCore/Workforce/WorkRoutingHost.swift`。

**Pi 能真实操作代码。** 官方 Pi 1.5.2 二进制在独立配置目录中运行，使用正式 JSON 事件流。真实回归让模型调用 `write`，Pi 写出文件，第二个模型请求收到工具结果，随后用同一个 native session 继续。没有使用假脚本冒充写文件。网络请求只连接本机临时 OpenAI 兼容 mock，不读取用户凭据。

**多 Agent 仍由一个调度权威管理。** 真实 Pi 调用了注入的 `dravion_capabilities.route_work` MCP，参数进入 Dravion 原有分工回调。员工范围、能力档位、权限、项目锁、席位、回执和父会话续接仍由 Host 管理，没有增加 Agent 直接调用 Agent 的旁路。

**工具过程已经可见。** Pi 事件现在包含工具参数、部分输出、最终输出、失败状态和耗时。React 投影把历史与运行中的工具步骤放进同一条会话；聊天先显示“已工作”，展开后看到“修改 hello.txt”、文件路径、写入内容和验证结果。修复还保证完成事件不会把开始事件的路径和输入覆盖成空对象。

**平台 ACP 镜像同步到 Pi 1.5.2。** `agents/pi/Dockerfile` 从 1.4.0 对齐到 1.5.2，pi-acp 保持 0.0.34。新镜像成功构建，并在容器内返回 ACP v1 `initialize`，声明 `loadSession: true` 和 `mcpCapabilities.http: false`。

**桌面 Pi 已有内核级文件边界。** `RelayPiSandbox` 在启动 Pi 前套用 Seatbelt：可写轮只能写工作区、artifact 和隔离配置/session 根，工作区外写入和子 shell 越界写入都会被拒绝；只读轮连工作区写入也被拒绝。边界不可用时直接拒绝执行。

**升级兼容已有固定事件夹具。** 真实 Pi 1.5.2 的 30 行 JSONL 夹具保存在 `docs/fixtures/pi-1.5.2-tool-events.jsonl`，覆盖 session、工具开始/渐进输出/结束、正文结束和 `agent_settled`。后续升级先重放字段，再跑真实任务。

**Pi 外部配置改用 CC Switch。** `CCSwitchConfiguration.swift` 以只读方式读取 `~/.cc-switch/cc-switch.db` 中 `app_type=codex AND is_current=1` 的服务商。当前解析结果为 `DeepSeek-company`、`api.deepseek.com`、`deepseek-flash`。Pi 的 `models.json` 只保存 `$DRAVION_PI_API_KEY` 引用，密钥仅进入本次子进程；切换 CC Switch 服务商后，下一次 Pi 调用自动跟随。Dravion 连接设置仍可显式切到手动配置。

## 3. 没做完什么

**平台模型网关的真实令牌链路没有在本轮重跑。** 本轮桌面与容器的 Pi 都直接使用 CC Switch 当前 DeepSeek 配置，证明了真实外部模型、工具调用和写文件。平台签发的 Run 短期模型令牌、gVisor 和 Tool Gateway 组合仍属于 M2 平台集成验证，不能用桌面 CC Switch 结果代替。

**真实 DeepSeek 桌面与容器任务都已完成。** 安装版实际回复了“CC Switch 全链路已打通”；隔离桌面任务 5 秒写入标记、使用 4,271 tokens；容器用同一服务商真实写文件，取消 2.114 秒，工具事件完整且容器已回收。

## 4. 证据

### 测试

原生全量测试在 60 秒硬上限内通过：RelayCore 789 项、82 个 suite；浏览器 6 项、2 个 suite；加上会话 113 项和 Bridge 23 项，共 931 项。根仓 `npm run verify` 通过，包含 47 个测试文件、549 项测试、类型检查、许可、边界和架构快照。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer python3 Scripts/test.py

cd /Users/dragonfly/codeproject/Dravion
npm run verify
```

真实 Pi 集成通过：写文件并续接 native session、真实调用注入的 `route_work` MCP、只读工具集合、测试密钥不落盘、工作区外和只读工作区写入拒绝。结果见 [Pi 集成日志](assets/2026-11-12-pi-superagent/pi-integration.txt)，原生汇总见 [native-summary.txt](assets/2026-11-12-pi-superagent/native-summary.txt)，根仓验证见 [verify.log](assets/2026-11-12-pi-superagent/verify.log)。

CC Switch 真实链路见 [桌面真实模型证据](assets/2026-11-12-pi-superagent/ccswitch-real-model.json) 与 [容器真实模型证据](assets/2026-11-12-pi-superagent/ccswitch-container-real.json)。桌面对话、两轮 native session、5 秒写文件和安装版消息均通过；容器真实写文件、渐进工具事件、2.114 秒取消和回收均通过。密钥扫描在 Pi 隔离目录中得到零命中。

### 构建

最终安装包版本为 0.1.0，构建号 `20261112114144`，严格代码签名检查通过。安装应用内 Pi 实际返回 1.5.2。`app.asar` SHA-256 为 `a3f334d58242e74355046b428c11297b048f2018c89a12e536d79f90721e509c`，原生宿主为 `babb46ad015a6e3375d805f71039edefeef2cf6e74a45f82ec14f358f5b6b7ee`，Pi 为 `ed7a2f112aed9a424d085134bedc2b9e5db5357b7908239159bc06601f024878`。摘要见 [build-ccswitch.json](assets/2026-11-12-pi-superagent/build-ccswitch.json)。

容器 ACP 握手结果见 [docker-acp-smoke.json](assets/2026-11-12-pi-superagent/docker-acp-smoke.json)。

容器写文件、工具事件和取消回收结果见 [pi-container-fixture.json](assets/2026-11-12-pi-superagent/pi-container-fixture.json)。

### 截图与窗口验收

最终安装版 smoke 的 11 项检查全部通过，包括 native startup、工具轨迹、两轮聊天、历史重载、头像、浅深色、员工列表、右侧浏览器、渲染器异常检查和进程清理。结果见 [result.json](assets/2026-11-12-pi-superagent/packaged-smoke-ccswitch/result.json)。

下面是隔离执行器写入工具后的真实安装包截图，证明 React 能展示 Pi 工具输入与结果；它不证明外部模型已鉴权。

![Pi 工具轨迹](assets/2026-11-12-pi-superagent/packaged-smoke/packaged-tool-trace.png)

下面截图来自最终安装后的真实用户数据，确认 Bot 的回答员工为 `Pi · Bot`，Pi 连接通过 CC Switch 真实返回正文。

![安装版 CC Switch 连接](assets/2026-11-12-pi-superagent/installed-ccswitch-connection.jpg)

![最终版 Pi 回复](assets/2026-11-12-pi-superagent/installed-final-pi-reply.jpg)

## 5. 需要你决定的问题

**只需在 CC Switch 里切换服务商。** Pi 默认跟随当前 Codex 配置，Dravion 不需要保存第二份 Key。若某个服务商不是 OpenAI 兼容端点，或模型不支持工具调用，仍会明确失败；这时在 Pi 连接中改为手动配置并单独验证。

## 6. 怎么自己复核

先打开 Dravion 的 Bot 头像详情，确认“回答员工”为 `Pi · Bot`。在“Dravion 功能 → 模型与连接”里检测 Pi，应看到 `CC Switch · DeepSeek-company · deepseek-flash 已返回正文`。之后发送“请只回复：CC Switch 全链路已打通”，再做一个只读文件任务，展开“已工作”查看工具输入和输出。

开发侧复核命令如下。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer swift test \
  --scratch-path .build --disable-automatic-resolution \
  --filter 'PiAgentTests|ToolActivityTests'

cd /Users/dragonfly/codeproject/Dravion
npm run verify
```

## 7. 参考

- 阶段完成记录：`docs/milestones/U-universal-desktop.md` 第 23 节
- 平台镜像记录：`docs/milestones/M2-runtime.md`
- 需求：R85、R86
- 决策：ADR-064
- 来源：`docs/source-provenance.md`

---

本轮没有提交、切分支、创建 worktree、推送或部署。安装前版本保存在 `/Users/dragonfly/.Trash/Dravion-ccswitch-final-previous-20261112-1142.app`，可恢复；更早的 Pi 接入版本仍保存在 `/Users/dragonfly/.Trash/Dravion-pi-superagent-previous-20261112-1040`。约 4.5 GB 的可重建构建目录已移到 `/Users/dragonfly/.Trash/Dravion-pi-superagent-build-artifacts-20261112-1045`，同样可恢复。
