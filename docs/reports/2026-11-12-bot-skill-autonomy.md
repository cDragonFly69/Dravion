# Bot 主动使用技能与重复工作自动化

日期：2026-11-12。范围：R40、R74、R85、R86、R90，macOS 原生宿主与现有桌面会话。

## 1. 一句话结论

Bot 的技能发现、按需读取、工具执行和结果展示已经接入，“重复工作优先自动化”也已成为共享执行原则。隔离验证能完成整条工具链；当前在线模型被服务商拒绝，真实模型的自主选择行为仍未验收成功。

## 2. 做完了什么

**按用途选择技能。** Bot 初始只接收有界的技能摘要，需要时再读取正文和附带资源。本机实际发现 27 份可自动使用的技能，扫描没有诊断错误；仅限显式调用的技能不进入自动目录。普通问答不要求无意义地调用工具。

**看到实际调用。** 会话区分“查看技能与工具目录”“加载技能”和后续命令、文件读取。开始与结束事件合并为同一条记录，保留输入、输出和失败状态。修复了 Pi 完成事件不带输入参数时丢失技能分类的问题，也让原生模型错误保留具体原因。

**重复工作直接复用程序。** 各执行器收到同一份原则：先查现有脚本、工作流和自动化；稳定步骤可以在授权范围内参数化、验证并保存，后续直接执行。模型负责首次编排、变化、判断和异常。继续使用现有自动化与调度入口，没有增加第二套引擎。

**保持技能边界。** 技能更新或停用后，下一轮会重新核对目录版本，必要时使用新 Pi 会话并保留宿主提供的任务背景。技能目录只获得读取权限，不能因此写入目录外的文件或增加账号权限。较长正文先提供读取位置，随后通过文件工具完整读取，界面不会把位置回执标成正文已加载。

技能扫描覆盖已安装的 `.codex/skills`、`.agents/skills`、`.claude/skills`、`.dsh/skills` 和 `.workbuddy/skills`；插件缓存包含停用和旧版本，未纳入扫描。正文文件上限为 256,000 字节，其中超过 28,000 字节的正文走显式文件读取。

### 各执行器能否主动选择

Claude、Codex、DSH 原生都具备按任务选择工具和技能的机制。Dravion 能提供哪些额外能力，还取决于具体接入方式和本轮权限；以下结论没有把静态接入检查当成各厂商的真实模型验收。

| 执行器 | 工具与技能选择 | 当前 Dravion 接入边界 |
| --- | --- | --- |
| Pi Bot | 原生工具循环，本轮补齐技能目录 | 真实 Pi／MCP／沙箱链路通过；在线模型返回 401 |
| Claude Code | 原生支持隐式选择，默认工具含 `Skill` | CLI 可读 Dravion 目录，并共享已安装的 Codex／Agents 技能 |
| Codex | 原生支持隐式选择，可按技能关闭 | CLI／App Server 可读 Dravion 目录；共享桌面传输未验证该目录注入 |
| DSH | 本机 headless 的 `skill`、`tool-skill` 已启用 | 沿用原生技能，当前没有注入 Dravion 员工技能目录 |
| WorkBuddy CLI | 默认工具已开放 `Skill` | 目录和策略由客户端决定，本轮未做模型实测 |
| WorkBuddy App | 工具由应用 Gateway 和权限管理 | 没有接入 Dravion 的统一技能目录 |
| OpenCode／API | 可调用角色权限内的文件、命令工具 | 当前权限表未放开 `skill`；API 还关闭了外部技能发现 |
| 豆包 App | 当前接入提供聊天 | 没有向 Dravion 暴露工具或技能接口 |

依据见 [执行器核对记录](assets/2026-11-12-bot-skill-autonomy/executor-audit.json)、[Claude 官方技能文档](https://code.claude.com/docs/en/skills)与 [OpenAI Docs 技能文档](https://learn.chatgpt.com/docs/build-skills)。技能说明提供做法，依赖的客户端专用工具仍须实际可用。

## 3. 没做完什么

真实在线模型验收未通过。使用当前 Bot 选择的 `deepseek-flash`、现有 CC Switch 地址与凭据发起隔离请求，服务商返回 HTTP 401，正文为 `unauthorized client detected`。这次请求未能进入成功的模型工具循环。

继续在线验收需要恢复该服务商对当前客户端的授权，或由用户在现有连接设置里选择有效配置。失败回执见 [real-model-evidence.json](assets/2026-11-12-bot-skill-autonomy/real-model-evidence.json)；本轮没有修改正式聊天、账号或模型选择。

## 4. 证据

针对性验证覆盖技能启停、显式调用策略、版本变化、长正文、路径边界、工具生命周期以及 Claude／Codex 执行指令。完整命令、数量和结果保存在 [验证记录](assets/2026-11-12-bot-skill-autonomy/verification.txt)。仓库 `npm run verify` 通过，桌面前端 319 项测试、类型检查和构建通过。

原生针对性测试 62 项通过。完整原生验收按调度、受限执行基准和其余用例分组，共 968 项通过，每个测试进程继续遵守 60 秒硬截止；单次全量运行达到截止后被终止，没有延长超时。数量以 [实际测试清单](assets/2026-11-12-bot-skill-autonomy/native-test-identifiers.txt)为准，针对性用例包含在完整清单内，不重复相加。

[Pi 工具回执](assets/2026-11-12-bot-skill-autonomy/pi-tool-loop.json)来自真实 Pi 1.5.2 进程、真实本机 MCP、Seatbelt 和文件操作。模型端使用确定性测试服务，共返回 5 次响应，驱动目录查询、正文加载、脚本执行和文件回读四次调用；输出确认为 `ALPHA`、`BETA`。未使用的技能正文没有进入请求上下文。这证明接入链路，不能证明在线模型一定会自主作出同样选择。

[本机目录摘要](assets/2026-11-12-bot-skill-autonomy/local-catalog-summary.json)来自只读的实际技能扫描。[构建与源码摘要](assets/2026-11-12-bot-skill-autonomy/verified-files.json)记录了验收使用的宿主、前端入口和关键源码指纹。

交付检查时，原生宿主与本轮关键源码仍匹配这些指纹；前端 `dist/renderer/index.html` 已被另一次并行构建更新。截图对应保留的验收指纹，不把之后生成的前端产物算作本轮已验收版本。

下面两张图通过现有原生宿主和生产 Renderer 回放上述真实 Pi 回执，使用隔离的样例会话；截图中的客户端身份属于样例，不代表它调用了在线模型。检查包含展开技能正文、查看文件结果、无页面异常以及进程退出和临时数据清理，详见 [界面检查](assets/2026-11-12-bot-skill-autonomy/ui-checks.json)。

![浅色界面的技能与工具回执](assets/2026-11-12-bot-skill-autonomy/bot-skill-trace-light.png)

![深色界面的技能与工具回执](assets/2026-11-12-bot-skill-autonomy/bot-skill-trace-dark.png)

## 6. 怎么自己复核

前提是 macOS、Xcode 和项目依赖已安装，并已准备 `platforms/desktop/.sidecars/pi/pi` 1.5.2 与锁定的 SwiftPM 依赖。下面的测试使用隔离目录，不调用在线模型；测试进程仍受 60 秒硬截止约束。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
python3 platforms/desktop/Scripts/test.py --scratch-path .build/skill-autonomy --locked --filter 'LocalSkillsTests|PiAgentTests|PiSandboxTests|ToolActivityTests|CapabilityDiscoveryTests|CodexCLITests' --log .build/skill-autonomy-verify/targeted-tests.log
```

界面回放复用本次保留的回执。先构建原生宿主和前端，再运行现有 Electron 验收入口；脚本会自动关闭自己启动的进程。

```sh
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer swift build --package-path apps/desktop-client/native --scratch-path platforms/desktop/.build/skill-autonomy --disable-automatic-resolution --product DravionDesktopHost
npm run build --workspace @dravion/desktop-client
DRAVION_NATIVE_HOST="$PWD/platforms/desktop/.build/skill-autonomy/debug/DravionDesktopHost" DRAVION_SKILL_TRACE_EVIDENCE="$PWD/docs/reports/assets/2026-11-12-bot-skill-autonomy/pi-tool-loop.json" node apps/desktop-client/scripts/smoke-electron.mjs --bot-skills
```

服务商授权恢复后，可通过 `RelaySmoke skill-autonomy <新的隔离目录> <sidecars目录> <实际state.json路径>` 重跑在线验收。该命令使用保存的 Pi Bot 模型，当前支持 CC Switch 凭据来源；结果写入隔离目录的 `real-model-evidence.json`。

## 7. 参考

本轮原则记录在 [AGENTS.md](../../AGENTS.md)、[调度规则第 8 节](../agent-scheduling.md)、[需求追踪](../requirements.md)和 [RelayAgentWorkGuide.swift](../../platforms/desktop/Sources/RelayCore/AgentWorkGuide.swift)。源码复用登记见 [source-provenance.md](../source-provenance.md)，完整完成记录见 [U 阶段文档](../milestones/U-universal-desktop.md)。

交付形态为工作区代码、隔离开发构建和仓库内证据，保留 `desktop/scheduler-visuals` 分支及已有并行改动。本轮没有提交、推送或替换 `/Applications/Dravion.app`。

安装补记（2026-11-12）：随后按用户要求修复项目卡片并更新安装版，构建 `20261112162117` 已包含本报告的技能接入，包内技能轨迹回放通过。安装、备份与清理证据见[项目卡片与安装报告](2026-11-12-project-card-toggle.md)；此次安装没有重新验证在线模型，也不改变上文的服务商 401 结论。
