# OpenManus 调研：架构与底层实现

调研日期：2026-11-10。对象：[FoundationAgents/OpenManus](https://github.com/FoundationAgents/OpenManus)，`main` 钉在提交 `3309bf4e416fb1c74b008f3e86494439a31bad53`（2026-11-02 推送）。许可 MIT，58.9k star、10.2k fork，Python，仓库 1.7 MB、`app/` 下 11,111 行。

**一句话结论：OpenManus 不是「一个 Agent」，而是一套极薄的 Agent 积木——`BaseAgent` 提供状态机与记忆，`ReActAgent` 把一步拆成 think/act，`ToolCallAgent` 把 think 变成一次 function-calling、act 变成顺序执行工具；上层 `PlanningFlow` 用「计划工具 + 状态标记」把多步串起来。它没有持久化、没有多机调度、没有审批，全部重心在「一轮对话里把工具调用串好」，这也是它小得能读完的原因。**

本文用于判断能否借鉴；**没有拷贝任何代码**，也没有把它的运行时引入 Dravion。

## 1. 事实层

分层是四段式的，每层只做一件事：

| 层 | 位置 | 职责 |
| --- | --- | --- |
| Agent | `app/agent/base.py`、`react.py`、`toolcall.py`、`manus.py` | 状态机、记忆、一步的 think/act、具体 Agent 的工具集 |
| Flow | `app/flow/base.py`、`planning.py`、`flow_factory.py` | 把「计划」拆成步骤，逐步交给 Agent 执行 |
| Tool | `app/tool/*`、`tool_collection.py` | 工具协议、工具集、具体工具（Python、编辑器、Bash、搜索、MCP） |
| 支撑 | `app/llm.py`、`app/sandbox/*`、`app/config.py` | 模型封装与 token 计账、Docker 沙箱、配置 |

依赖是普通的 Python 生态：`pydantic` 做数据模型，`openai` SDK 直连（含 Azure、Bedrock 分支），`tiktoken` 数 token，`playwright`／`browsergym` 做浏览器，`docker` 包管沙箱，`mcp` 接外部工具。没有工作流引擎，没有消息队列，没有数据库。

## 2. Agent 层怎么跑

`BaseAgent.run()` 就是整个系统的发动机，二十行：进入 `RUNNING` 状态，循环 `while current_step < max_steps and state != FINISHED`，每轮 `step()` 一次，结束前检查「是不是卡住了」。状态用上下文管理器切换，异常即转 `ERROR`；跑完清理沙箱。

`ReActAgent.step()` 只有三行：先 `think()`，不该动就返回，该动就 `act()`。真正的内容在 `ToolCallAgent`：

`think()` 把 `next_step_prompt` 作为一条 **user 消息追加到记忆末尾**，然后带着全部工具的定义调用 `llm.ask_tool()`。模型返回的 `tool_calls` 被记成一条带 tool_calls 的 assistant 消息。这里有个值得注意的设计：思考提示不是 system，而是每轮重新追加的 user 消息——用重复注入对抗长上下文里「下一步该干什么」的漂移。

`act()` 按顺序执行每个工具调用：校验工具名是否在集合里、`json.loads` 解析参数、执行、把结果包成 tool 消息回填记忆。单个工具出错不抛出，而是变成 `Error: ...` 的观察结果继续下一轮——错误是上下文的一部分，不是控制流。

「卡住」的判定很朴素：最近一条 assistant 消息如果与前面某条内容完全相同、重复计数超过阈值（默认 2），就往 `next_step_prompt` 前插一段「观察到你重复了，换策略」的提示。没有反思模型，没有分支重试，只是 prompt 层面的纠偏。

`max_observe` 限制单条观察长度（默认 10000 字符），防止一条工具输出把上下文撑爆。

## 3. Flow 层怎么组织多步

`PlanningFlow` 是唯一实现完整的多步编排：先用模型 + `PlanningTool` 生成一份「步骤清单」，每一步有 id、描述、状态（`not_started`／`in_progress`／`completed`／`blocked`），再循环「取当前步骤 → 选执行者 → 执行 → 更新状态」，最后 `_finalize_plan()` 汇总。

执行者的选择只有两种：默认取主 Agent，或者按步骤里写的 `[agent_name]` 标记挑一个。计划本身就是模型的一次工具调用，状态靠规划工具自己维护，流程只读状态、不重算计划——所以它没有「计划失败怎么回滚」这一层。

`FlowFactory` 目前只注册了 PLANNING 一种。换句话说，OpenManus 的「多层编排」是：**一个 LLM 生成的待办列表 + 一个通用 Agent 逐条执行**，与 Dravion 的阶段化调度（规划员拆任务 → 执行者做 → 质检 → 复审，各自有角色与预算）不是同一个量级的东西。

## 4. 工具层与底层执行

工具协议极简：`BaseTool` 的 `to_param()` 输出 OpenAI function 的 `{name, description, parameters}`，`__call__` 转 `execute()`。`ToolResult` 有四个字段（`output`／`error`／`base64_image`／`system`），还实现了 `__add__` 以便合并结果。`ToolCollection` 是名字到实例的字典，提供 `to_params()`、`execute(name, input)`、`add_tool()`。

底层执行的三种方式，差别很大：

Python 代码走 `PythonExecute`，用 `multiprocessing.Process` 起子进程执行，`join(timeout)` 后没退出就 `terminate()`，默认 5 秒。共享的 `manager.dict` 回收结果。这是**同机、同用户权限**的执行，隔离靠进程加超时，不靠容器。

命令执行走 `Bash` 工具或沙箱版的 `SandboxShellTool`；文件修改走 `StrReplaceEditor`（字符串替换式编辑，和 Claude Code 的那套思路一致）。

真正的隔离在 `app/sandbox/`：`DockerSandbox` 用 `docker.from_env()` 起容器，`mem_limit` 限内存，`network_mode="none"` 默认断网（除非显式开），`detach=True` 常驻，命令通过 `exec` 进去跑。但 `config.sandbox.use_sandbox` 默认是 **False**，`create_sandbox_client()` 返回的 `LocalSandboxClient` 只有被显式 `create()` 时才起容器——**开箱即用的路径是不隔离的**，这一点必须看清。

浏览器有两套：内置 `browser_use` 工具（Playwright 驱动），以及通过 MCP 连 `browser-use --cli-mcp` 子进程；后者的工具直接进 `ToolCollection`，与本地工具混在一起。MCP 支持 SSE 与 stdio 两种传输，配置在 `config.mcp_config.servers`。

## 5. 模型层

`LLM` 是单例（按 config 名缓存），按 `config_name` 取模型设置。它自己数 token：`tiktoken` 编码器，模型不在预设里就退回 `cl100k_base`；图片按尺寸估算高细节 token。累计输入／输出 token，`max_input_tokens` 没配就永不拒绝。三个入口 `ask()`、`ask_with_images()`、`ask_tool()` 都先算输入 token、再决定 `max_tokens` 还是 `max_completion_tokens`，超限抛 `TokenLimitExceeded`，被 `ToolCallAgent.think()` 捕获后把 Agent 判成 `FINISHED`。

重试交给 `tenacity`。没有预算概念、没有按任务结账、没有失败归因——token 只是「别超模型的上下文窗口」。


### 5.1 它自己不是 CLI 的壳

常见误解是「这类框架底层都在驱动某个 CLI Agent」。OpenManus 不是：它**没有底层 CLI**，模型调用是自己用 SDK 直连的。

`app/llm.py` 里只有三种客户端：`AsyncOpenAI`（OpenAI 兼容端点，默认路径）、`AsyncAzureOpenAI`、以及 boto3 包出来的 Bedrock 分支。`config/config.example.toml` 的默认值指向 `https://api.anthropic.com/v1/`，另有 azure、google、ollama、jiekou、ppio 五份示例——全都是「改 `base_url` + `api_key` + 模型名」，没有一份是「启动某个 CLI 再与它对话」。

真正被它当子进程拉起来的只有四类，且都不是 Agent CLI：

| 子进程 | 位置 | 用途 |
| --- | --- | --- |
| `uvx browser-use --cli-mcp` | `app/agent/manus.py:19–20`、`app/agent/browser.py:96–101` | Browser Use CLI 3.0，以 MCP stdio 方式接入，暴露 `browser_exec`／`browser_screenshot`，会话跨调用保持 |
| 任意 shell 命令 | `app/tool/bash.py:35`（`create_subprocess_shell`） | Bash 工具本身 |
| `docker exec` | `app/sandbox/core/sandbox.py` | 沙箱内跑命令（默认不启用） |
| 用户配置的 MCP server | `config/mcp.example.json`（SSE 或 stdio） | 外部工具，含任意命令 |

另外 `PythonExecute` 用 `multiprocessing` 起子进程执行代码，`chart_visualization` 用 `asyncio.create_subprocess_exec` 渲染图表——都是执行工具，不是对话式 CLI。

这一点与 Dravion 的取向正好相反：Dravion 桌面端是**驱动别人家的客户端**（Codex、Claude Code、DeepSeek Harness 各自带自己的 loop、工具与登录），OpenManus 是**自己当那个 loop**，只把浏览器这一件事外包给 Browser Use 的 CLI。两者打算解决的问题不同：前者要复用用户已付费的订阅与各家能力差异，后者要一个不依赖任何客户端的通用 Agent。

## 6. 和 Dravion 的关系

能借鉴的三点是步骤提醒、重复观察和工具失败语义。2026-11-10 用户确认后已按 ADR-060 适配到现有宿主；以下是实施后的状态，替代最初调研对 Dravion 能力的简化描述。

第一，每次宿主发起调用都追加「目标、已验证、未完成、本步、验收」摘要，上限 500 估算 tokens。原本已有的任务／会话上下文和背景去重继续使用，不声称能够注入 Codex／Claude 内部的每个工具循环。

第二，原有活动时钟和重复结果观察扩展为同一作用域连续三次完整结果重复；排除片段、轮询和原生事件重放。不同完整结果、新计划与文件快照变化清除计数，只有已有下一次调用才附一次纠偏，消费跨重启保留；原未知操作不能重放。

第三，工具网关保留每项 content 与 structuredContent，先识别完整输出末尾错误再截断，分类参数错误、执行失败、权限拒绝、待用户处理和结果未知。所有诊断不自动重试；错误进入模型可读结果并不意味着吞掉失败或记为完成。

**不建议借鉴的部分**：它的编排（计划列表 + 单 Agent）、它的隔离（默认不沙箱）、它的状态（无持久化，进程退出全丢）、它的多 Agent（只是按名字挑执行者）。这几项 Dravion 的 `RelayScheduler`、单写者 SQLite、租约与审批链都更完整，退回去是倒退。

许可上它是 MIT，属可导入类别。本次机制适配复用了 Dravion 既有代码，没有导入 OpenManus 源码或运行时；来源与差异已登记到 `docs/source-provenance.md`。测试、真实模型小样本对照、发行包验收及限制见 [实施报告](../reports/2026-11-10-openmanus-step-guidance.md)。

### 6.1 能干活的边界

能干活，但「活」的类型很窄，判断依据是它的工具集与控制流，不是社区评价。

**够用的一类**：一次性脚本、数据处理与画图、网页抓取与操作、在单文件或少量文件上做替换式修改、跑命令看输出。这些任务的特征是「目标明确、步骤少、结果肉眼可验」，正好落在它 20 步上限与无上下文压缩的设计里。

**写代码这件事**：机械上齐了——`SWEAgent` 就是 `Bash` + `StrReplaceEditor` + `Terminate` 三件工具，配一份「每次只发一个工具调用」的 Devin 式系统提示。但它缺四样让工程任务成立的东西：

其一，没有「跑测试 → 读失败 → 改」的硬闭环。仓库里没有任何测试类工具，`Bash` 能跑 `pytest`，但要不要跑、失败算不算过，全凭模型自觉；没有「未通过测试不得声明完成」这种判定。

其二，上下文不压缩。`Memory` 就是消息列表，`max_observe` 只截断单条观察（默认 10000 字符），历史越跑越长，`max_input_tokens` 没配就永远不拒绝，撑满时表现为模型开始重复或跑偏，而不是明确的「上下文不足」。

其三，编辑器是「字符串替换 + 4 行上下文片段」（`SNIPPET_LINES = 4`，超过 16000 字符就截断并提示先用 `grep -n` 定位）。单文件小改没问题，多文件重构容易错位，且没有 git 概念——改坏了只能靠 `undo_edit` 逐步回退。

其四，默认没有刹车。沙箱默认关闭、没有审批、没有预算，写坏文件或跑坏命令的成本直接落在本机。

所以它做得出「给我写个脚本抓这个页面并画图」，做不稳「在这个仓库里把这三个模块重构成一个接口并让测试全绿」。后者需要的是持续上下文、测试门禁与回滚能力，恰是 Dravion 把活交给 Codex／Claude Code 这类代码专精客户端、自己只做调度与审计的原因。

## 7. 复核用到的锚点

钉住的提交是 `3309bf4e`，下面文件在该提交上的 SHA-256：

| 文件 | SHA-256（前 16 位） | 说明 |
| --- | --- | --- |
| `app/agent/base.py` | `d47eb88a4ed0487b` | 主循环、状态机、卡住判定 |
| `app/agent/toolcall.py` | `01d514133932e8d5` | think/act、工具执行与回填 |
| `app/flow/planning.py` | `d5a81791dca87ae5` | 计划列表与逐步执行 |
| `app/llm.py` | `c9fd72396fccd8e2` | token 计账与三个调用入口 |
| `app/tool/tool_collection.py` | `704b7ff76d7b7892` | 工具集合与执行 |
| `app/sandbox/core/sandbox.py` | `424720fa19f43c68` | Docker 沙箱（默认不开） |
| `app/tool/python_execute.py` | `c6bf31db1c1226b1` | 子进程执行与超时 |
| `app/agent/manus.py` | `8ad579bf731d1d14` | Manus 的工具集与 `uvx browser-use` 接入 |
| `app/agent/browser.py` | `3452d54a3ba8694b` | 浏览器 Agent 的 MCP stdio 初始化 |

外部资料：[仓库主页](https://github.com/FoundationAgents/OpenManus)、[README](https://raw.githubusercontent.com/FoundationAgents/OpenManus/main/README.md)、[结构梳理（第三方）](https://github.com/liyedanpdx/llm-python-patterns/blob/main/cases_analysis/tree_structures/openmanus_structure.md)、[双循环分析（第三方）](https://cloud.tencent.cn/developer/article/2758308)。正文结论均以自己读代码为准，第三方文章只用于交叉印证。
