# Pi 主执行器收尾与隔离证据方案（R85／R86／ADR-064）

状态：P0–P4 已执行完成；平台 gVisor 与平台签发模型令牌仍归 M2 联调。写于 2026-11-12，依据 `docs/reports/2026-11-12-pi-superagent.md` 与仓库当前代码。

## 1. 结论

桌面 Bot 的 Pi 接入已经在 ADR-064 下落地，代码、镜像和报告都在，这份方案不再讨论“选哪个 harness”。它只收尾三件事：真实模型鉴权后的端到端验收、平台容器在新版本下的复验、用 Dravion 自己的边界补上 Pi 没有内置沙箱这件事。DeepSeek Harness 不进本轮，只作为第二宿主的候选留在最后一节。

截至同日执行：桌面 Pi 和容器 Pi 都已通过 CC Switch 当前的 `DeepSeek-company / deepseek-flash` 完成真实外部模型任务。桌面完成真实对话、两轮 native session 和写文件；容器完成真实写文件、工具事件、2.114 秒取消和回收。宿主现在用 macOS Seatbelt 限制 Pi 及全部子进程，无法建立隔离时拒绝启动。

## 2. 现状

能用的部分已经有代码和证据，缺的是三条没有闭环的验收。下表只列与本方案相关的部分，完整清单在 U 阶段第 23 节。

| 能力 | 位置 | 现在的证据 |
| --- | --- | --- |
| 桌面 Pi 1.5.2 执行器，JSON 事件模式、native session、工具轨迹 | `platforms/desktop/Sources/RelayCore/PiAgent.swift` | 报告第 4 节，931 项原生测试 |
| CC Switch 当前 Codex 配置解析，密钥只在调用时读取 | `platforms/desktop/Sources/RelayCore/CCSwitchConfiguration.swift` | 真实桌面对话与写文件，见 `ccswitch-real-model.json` |
| 一次性迁移与非 Pi 员工改写 | `platforms/desktop/Sources/RelayCore/Workforce/` | installed-state.json |
| 平台 ACP 镜像固定 1.5.2 + pi-acp 0.0.34 | `agents/pi/Dockerfile` | docker-acp-smoke.json |
| 来源与许可登记，A 类 MIT | `docs/source-provenance.md` | 第 272 行，含提交与归档哈希 |

原先缺少的三条现在已经闭环：真实模型改用本机 CC Switch 的当前 Codex 配置；1.5.2 镜像完成真实外部模型写文件；桌面 Pi 的越界写入和只读边界都有内核级用例。

## 3. 目标与范围

目标有三条。第一，Pi 在本机用真实 DeepSeek 完成一次只读回答和一次写文件，工具输入输出可在历史里展开。第二，容器镜像在 1.5.2 版本下重跑 M2 的三条退出条件。第三，越界写入和密钥落盘各有一次失败或零命中的可重跑用例。

不做的事同样明确：不改 ADR-064 定的调度权威，不新增 Agent 直接调用 Agent 的通道；不把 Pi 的 TUI 或源码拷进 `apps/`、`packages/`；不动 `route_work` 的 MCP 契约；不引入新的运行时宿主。ADR-063 的门禁仍然有效，同一改动不能同时动协议、数据库和 UI。

## 4. 方案主体

整套东西按四层摆放，各层只负责一件事，层与层之间用已有契约连接。

### 4.1 桌面执行器

桌面继续跑 Pi 官方独立二进制，通过 `PI_CODING_AGENT_DIR` 使用隔离配置目录。Pi 默认只读 CC Switch 当前启用的 Codex 服务商，地址、默认模型和密钥都在每次调用前现读，不复制进 Dravion 状态或 Pi 配置文件；只有用户显式切到手动模式时，才使用连接自己的地址和 Keychain/环境变量。可写轮提供 read、grep、find、ls、edit、write、bash；只读轮只提供前四个，且不靠提示词或计划模式“自觉”守边界，而是进程启动时就不注入写工具。

每轮调用的 MCP 只暴露本轮允许的能力，`route` 与 `route_work` 二选一挂载，调用结束即销毁。Pi 的原生子 agent 和临时 CLI 不计入员工分工，这条继续按 ADR-064 执行。

### 4.2 平台容器

容器侧保持 Pi 加 pi-acp 的组合，镜像里不装桌面用的注入路径。所有 MCP 由平台把 Tool Gateway 地址写进容器内的 `mcp.json`，不依赖 ACP 透传，因为 pi-acp 0.0.34 的 `mcpCapabilities.http` 声明为 false。

容器需要一次版本对齐后的复验。镜像从 1.4.0 换到 1.5.2 只验证了握手，没有验证真实任务，而复验的三条标准 M2 已经定义过：真实 Agent 在沙箱里完成写文件、取消在 5 秒内生效、沙箱回收。

### 4.3 隔离与最小权限

Pi 默认没有沙箱也没有权限弹窗，这是选它的代价，所以边界必须由宿主给。桌面侧用执行 stage 决定工具集合和可写范围，`bash` 与文件工具共享同一套策略，避免出现命令被限制、文件工具却能绕过去的裂缝。平台侧继续用容器加 gVisor，uid 10001、`PI_OFFLINE=1`、遥测关闭。

如果要更强的隔离，Earendil 自己开源的 `gondolin`（Apache-2.0，Linux microvm）是候选，但它属于新增依赖，需要先登记来源再由你确认，本轮不引入。无论用哪种隔离，判断标准一致：宿主确认不了隔离生效时，拒绝执行而不是降级放行。

### 4.4 证据链

Pi 的 native session 是权威来源，Dravion 只做投影。每个工具步骤保留开始、部分输出、结束三段事件，历史与运行中走同一套渲染；报告里贴的截图必须能从 session 文件回溯到同样的工具参数。

为了让升级可验证，把一次完整的 1.5.2 事件流录成固定夹具，升级 Pi 时先重放夹具比对 `tool_execution_start`、`tool_execution_update`、`tool_execution_end`、`agent_settled` 的字段，再跑真实调用。夹具放 `docs/fixtures/`，与现有做法一致。

## 5. 阶段与退出条件

五个阶段，按依赖串行。真实模型凭据直接沿用本机 CC Switch，不要求在 Dravion 再保存一份。

| 阶段 | 做什么 | 退出条件 | 估时 |
| --- | --- | --- | --- |
| P0 基线复核 | 确认固定版本、哈希、Node 下限，跑一遍现有测试 | `swift test --filter 'PiAgentTests\|ToolActivityTests'` 与 `npm run verify` 全绿，版本号仍为 1.5.2 | 半天 |
| P1 真实模型验收 | 默认读取 CC Switch 当前 Codex 服务商，发只读消息、两轮续接和真实写文件任务 | 回复进入 Bot 会话；写文件成功；native session 续接；模型探测由实际回复确认 | 已完成 |
| P2 容器复验 | 用 1.5.2 镜像和同一 CC Switch 服务商跑真实写文件，中途取消一次 | 写文件成功、取消 2.114 秒生效、容器回收；Docker 默认运行时通过，gVisor 留给平台联调 | 1 天 |
| P3 越界用例 | 构造工作区外写入、只读轮写文件、密钥落盘三个用例 | 三个用例分别得到拒绝、工具不存在、扫描零命中，且都有日志 | 1 天 |
| P4 收口 | 事件夹具归档，更新 U 阶段完成记录与报告 | `npm run verify` 通过，报告进 `docs/reports/`，证据进 `assets/` | 半天 |

P0 和 P2 可以并行，因为它们操作的对象不同：一个在桌面源码，一个在镜像。P1 与 P3 都依赖 P0 的基线结论，P4 必须等前四个阶段全部有证据。

## 6. 许可与来源

Pi 与 pi-acp 都是 MIT，登记为 A 类，可以拷进任何目录。当前 `third_party/pi` 只放许可证、来源清单和固定版本说明，没有放源码树，这个做法继续保留；真要在 Dravion 代码里 import `@earendil-works/pi-agent-core`，再按 `third_party/<name>/` 补登记。

交付前按第 5 节复核一次：Apache-2.0 的 gondolin 如果被引入，属于 A 类但需要保留 NOTICE 并标注修改过的文件。任何阶段都不把 `.pi` 目录、session、凭据写进仓库。

## 7. 风险与回滚

三条主要风险。上游发布 1.5.2 之后改过事件字段，会让投影悄悄丢数据，应对办法是 P4 的夹具重放。pi-acp 长期停在 0.0.34，ACP 能力声明与 Pi 新版本可能脱节，应对办法是容器复验固定跑一次握手加一次真实任务。Pi 无沙箱的默认行为在开发机上最危险，应对办法是只读轮不注入写工具，且所有验收都在容器或隔离目录里做。

回滚路径不变：安装版保留上一份应用副本，镜像按标签回退，配置目录独立，删掉即恢复默认。

## 8. 需要你决定的问题

第一，Pi 的外部凭据来源已确定为 CC Switch 当前 Codex 配置，同时保留手动配置。默认模式不需要用户重复填写 Key；CC Switch 切换服务商后，Pi 下一次调用自动跟随。

第二，DeepSeek Harness 要不要作为第二宿主试点。选项一是不引入，只把它的事件日志模型当参考，零依赖；选项二是新建 ADR，在 `platforms/dsh` 放一份独立进程，代价是多一套 230 包的依赖、一套 Node 版本要求，并且和 pi-acp 的 ACP 职责重叠。

第三，平台侧要不要把 Pi 升级成“可换执行器”的接口。现在桌面和容器各自固定 1.5.2，换版本要改两处；做成接口能统一，但属于协议层改动，按 ADR-063 得单独立项。

## 9. 复核命令

下面三条覆盖本方案的主要验证面，前置条件是 Xcode 命令行工具和 Node 22.19 以上。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer swift test \
  --scratch-path .build --disable-automatic-resolution \
  --filter 'PiAgentTests|ToolActivityTests'

cd /Users/dragonfly/codeproject/Dravion
npm run verify
```

容器侧命令在 P2 落地时补进报告，沿用 `agents/pi` 的构建方式，不在这里写死镜像标签。

## 10. 参考

- 需求：R85、R86，见 `docs/requirements.md` 首节
- 决策：ADR-064、ADR-063，见 `docs/decisions.md`
- 已完成报告：`docs/reports/2026-11-12-pi-superagent.md`
- 阶段记录：`docs/milestones/U-universal-desktop.md` 第 23 节、`docs/milestones/M2-runtime.md`
- 来源：`docs/source-provenance.md` 第 272 行
