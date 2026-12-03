# REA 与 Craft Anything 接入 Dravion 的只读调研

核对日期：2026-11-14。建议把二者作为独立的本地工具进程接入现有 MCP 能力租约，员工与私人 Bot 继续使用 Dravion 自己的执行流程。当前不能把「已存有 REA 源码」或「已安装上游 skill」表述为员工已经能调用。

## 上游接口与依赖

两个项目都真正提供 MCP 和 CLI，基础检查不需要另外提供模型密钥。Craft Anything 自带的 rebuild/AI 流程会调用其他编码 Agent，应作为另一项明确能力选择，不能为了使用它的分析工具就引入第二套调度。

| 项目 | 本次核实的接口 | 依赖与许可 |
| --- | --- | --- |
| REA | npm 包 `rea-agents`，命令 `rea` / `rea-agents`；`rea mcp` 为 stdio；`rea mcp --http --host 127.0.0.1 --port 9100` 为 Streamable HTTP，端点 `/mcp`；逐工具 CLI 通常支持 `--json` | Node `^22.23.4 || ^24.22.1 || >=26.12.1`；MIT，另带第三方许可清单；静态 JS 分析无需原生反编译引擎，原生深度分析按需选 Ghidra/Hopper/IDA/Kuna，APK 按需配 JADX |
| Craft Anything | `craft-anything-cli mcp` 为换行分隔 JSON-RPC 2.0 over stdio；`commands`、`capabilities`、逐工具子命令；`rebuild` 是其独立的生成工作流；本次未发现可直接配置的 HTTP/REST 服务入口 | 当前 main 和最新 release 为 0.6.1；源码构建要求 Rust ≥1.97；`Cargo.toml` 是 **MIT OR Apache-2.0** 双许可，GitHub metadata 只显示 Apache，不能据此漏掉 MIT；基本解码、反汇编、反编译内置，Ghidra 等按需外接 |

REA 上游最新正式版为 6.9.0，本仓和本机 `~/codeproject/REA/rea` 的已有副本为 6.8.0。本次未更新任何副本。上游快照提交分别为 REA `69386962569de27a1201847bf50a8c9ea592c5bd`、Craft Anything `2f99163b1bc75b59a00a36ff273484fdb794d112`。

## 具体构建与运行命令

以下是后续实施时可用的命令，本次没有安装、构建或执行这些程序。优先复用仓内固定源码；上游的 `setup` 会修改其他 Agent 客户端配置，不能代替 Dravion 宿主接入。

REA 可直接从已有目录构建，运行时使用 Node 和入口脚本的绝对路径，避免每轮调用重新解析 npm 包。

```sh
cd /Users/dragonfly/codeproject/Dravion/packs/rea/upstream
npm ci
npm run build:cached
node /Users/dragonfly/codeproject/Dravion/packs/rea/upstream/scripts/rea.mjs mcp
```

REA 的 MCP 定义可采用下列形态；`command` 应替换为实际固定 Node 路径。

```json
{"command":"/absolute/path/to/node","args":["/Users/dragonfly/codeproject/Dravion/packs/rea/upstream/scripts/rea.mjs","mcp"]}
```

Craft Anything 尚未在 `~/codeproject/` 找到源码副本。按仓库复用准则，将固定版本源码、LICENSE-MIT、LICENSE-APACHE、NOTICE 和 ATTRIBUTION 一并导入 `packs/craft-anything/upstream/` 并登记来源后，仅编译 CLI 即可，不必构建桌面 UI。

```sh
cargo build --release -p craft-anything-cli --manifest-path /Users/dragonfly/codeproject/Dravion/packs/craft-anything/upstream/Cargo.toml
/Users/dragonfly/codeproject/Dravion/packs/craft-anything/upstream/target/release/craft-anything-cli mcp --all-tools --restricted
```

上游也提供独立的 macOS universal CLI zip，最新正式版为 v0.6.1，可作为运行时分发选项；源码留存和来源登记仍按仓库准则进行。CLI 无需桌面 UI 的 Linux 图形依赖。官方另一安装方式为 `cargo install --path apps/craft-anything-cli`。

## 必须确定的配置

Dravion 接入层必须保存可执行文件绝对路径、参数、固定版本、工具白名单、工作目录/证据目录和进程生命周期。分析引擎、网络与执行权限按任务配置，不能从用户全局客户端配置隐式继承。

- REA：基础静态分析无必填 API key。需要 Ghidra 时设置 `GHIDRA_INSTALL_DIR`；选定 JDK 未在 PATH 时设置 `JAVA_HOME`，上游示例为 JDK 21。Linux 的相关子进程分析还要求 procps 兼容的 `ps`。JADX 的 MCP bridge 按具体分析能力配置 `REA_JADX_MCP_JAR`。Hopper/IDA 不应随产品自动捆绑。
- REA：现有 Gateway 缓存一次 `tools/list`，因此保留默认 `REA_MCP_TOOL_CATALOG_PROFILE=full`；不能假设 `hot-cold` 动态发现能自动刷新。工具仍由 Dravion 白名单筛选。
- Craft：默认 Clean room 不读取目标内部源码/文件；需要内部分析时显式选 `--deep`，需要纯外观观察时用 `--clean-room` 固定本轮模式。`--project /absolute/path/investigation.cany` 固定证据工程，不能让多个员工共用同一可写会话目录。
- Craft：`--all-tools` 解决 Gateway 现有目录缓存与它默认动态 `enable_toolset` 的不匹配，再由 Dravion 筛选允许工具；`--restricted` 隐藏机器操作，且默认关闭 web/capture，网站任务才按需要加 `--allow-web` / `--allow-capture`。这些都是真实 CLI 参数。
- Craft：不要全局加 `--allow-run`，它表示所有调用视为已同意。需要执行目标/改变设备的能力应接现有 Dravion 执行授权；现有研究范围内不建议直接暴露它的 `ai`/`rebuild`/后端配置工具。

## Dravion 当前接入缺口

平台侧的 Pack/Gateway 和桌面本地插件是两条已存在但不同的路径，不能只改全局 Pi/Codex MCP 配置便宣称 Dravion 接通。

- `packs/rea/` 当前只有 `upstream/`，没有 `pack.yaml` 或 Dockerfile；`loadPacks()` 明确跳过缺少 `pack.yaml` 的目录。因此 REA 尚未注册。平台方案应补既有 Pack 清单和独立 runner，按 `scope: run` 隔离每个分析会话，复用 Gateway 的 stdio 或 Streamable HTTP 支持。
- `packs/craft-anything/` 尚不存在，应采用同一 Pack 结构，不在 `apps/`、`packages/` 复制整套上游引擎。
- 桌面 `DesktopLocalPluginID` 只有 files/images/git/knowledge/skills/automation/browser 七项；`.dravion-plugin.json` 安装时按内置包逐字段核对，不允许外部命令、URL 或代码。它目前不是通用外部 MCP 安装器。
- `PiAgent.swift` 每轮设置隔离 `PI_CODING_AGENT_DIR` 并写入自身 `mcp.json`，只注入 dravion_capabilities、dravion_browser、dravion_media。上游 `setup` 写用户全局 Pi/Codex 配置不会被这条路径自动使用。
- 面向当前桌面 Bot/员工，需在现有宿主能力机制内增加受管外部工具进程/适配器，复用逐调用租约、工具白名单、授权与撤销，随后注入现有连接。无需新建 Agent Router 或另一套员工调度。具备 bash 的员工可直接运行已安装 CLI，但这只是命令行用法，不等于正式 MCP 插件已安装。

相关源码：`packages/pack-registry/src/registry.ts:78`、`apps/tool-gateway/src/upstreams.ts:74`、`apps/tool-gateway/src/upstreams.ts:132`、`apps/desktop-client/native/Sources/DravionDesktopHost/LocalPluginCatalog.swift:5`、`platforms/desktop/Sources/RelayCore/PiAgent.swift:62` 与 `:211`。REA 要求对应 R11 / M5 §4.5；现有插件边界对应 ADR-069。

## 可复核命令与验收口径

运行时装好后可以先做无模型检查，再通过真正的 Dravion 员工调用一个授权样本。CLI 检查成功不等于工具已经注入模型。

```sh
node /Users/dragonfly/codeproject/Dravion/packs/rea/upstream/scripts/rea.mjs --version
node /Users/dragonfly/codeproject/Dravion/packs/rea/upstream/scripts/rea.mjs mcp doctor --json
node /Users/dragonfly/codeproject/Dravion/packs/rea/upstream/scripts/rea.mjs doctor --provider ghidra --json
craft-anything-cli --version
craft-anything-cli commands
craft-anything-cli capabilities
craft-anything-cli doctor
```

集成验收必须包含真实 MCP `initialize`、`tools/list`、允许工具的 `tools/call`、Dravion 会话内可见回执与证据路径、停止后进程退出，以及未授权工具确实不可调用。本次是源码和文档调研，没有执行上述验收。

## 一手来源

上游接口、版本和许可由以下文件与发布页交叉核对。GitHub raw 域名连接失败，使用公开 GitHub Contents API 读取其 base64 内容；没有读取账户凭据。

- [REA README](https://github.com/morluto/rea/blob/main/README.md)、[package.json](https://github.com/morluto/rea/blob/main/package.json)、[server.json](https://github.com/morluto/rea/blob/main/server.json)、[安装与手动 MCP 配置](https://github.com/morluto/rea/blob/main/docs/getting-started/installation.md)、[HTTP MCP 参数源码](https://github.com/morluto/rea/blob/main/src/main/mcpHttpArguments.ts)、[6.9.0 release](https://github.com/morluto/rea/releases/tag/rea-agents-6.9.0)。
- [Craft Anything README](https://github.com/storytold/craft-anything/blob/main/README.md)、[Cargo.toml](https://github.com/storytold/craft-anything/blob/main/Cargo.toml)、[CLI 命令源码](https://github.com/storytold/craft-anything/blob/main/apps/craft-anything-cli/src/main.rs)、[MCP 实现](https://github.com/storytold/craft-anything/blob/main/crates/mcp/src/lib.rs)、[客户端注册实现](https://github.com/storytold/craft-anything/blob/main/crates/setup/src/clients.rs)、[v0.6.1 release](https://github.com/storytold/craft-anything/releases/tag/v0.6.1)。

## Electron 等待机制补充

已读 Electron 官方 main 的 `lib/browser/api/web-contents.ts`，blob SHA `18f3bbcd368fa81c9697ff0d792fd776ab251ed7`。44–52 行的 `waitTillCanExecuteJavaScript` 只有在 `getURL()` 非空且 `!isLoadingMainFrame()` 时直接返回，否则等待 `did-stop-loading`；60–63 行的 `executeJavaScriptInIsolatedWorld` 在执行前确实 await 此函数。它没有检查 `dom-ready`，因此 dom-ready 已发生但主框架仍处于 loading 时，该 API 仍会等；慢图片造成这一状态时与 15 秒桥接超时相符，这是基于源码的解释，还不是本机 Electron 45 实测。

官方 `debugger.md:80–95` 确认 `debugger.sendCommand` 可以发送 CDP 方法并返回结果/失败；`Runtime.evaluate` 的官方协议定义支持 `contextId`、`returnByValue` 和 `awaitPromise`，可指定已有隔离 context。尚未完成 `Page.createIsolatedWorld` 定义的独立摘录，不把这一项写成已核实。官方 debugger 文档同时说明导航发生前调用可能等到导航，且 DevTools 打开会触发 detach；替换实现应显式管理 context、导航失效和 debugger 生命周期。

来源：[Electron web-contents.ts](https://github.com/electron/electron/blob/main/lib/browser/api/web-contents.ts#L44)、[Electron debugger API](https://github.com/electron/electron/blob/main/docs/api/debugger.md#L80)、[CDP Runtime.evaluate 定义](https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/js_protocol.pdl#L1540)。

## 本次操作边界

本次只读取项目源码、公开上游和本机相关源码位置，证据性笔记放在 `/tmp`。没有安装依赖、修改仓库、执行测试、读取凭据或打开浏览器页面。web-access 前置检查复用了原有 Chrome/Proxy；日志没有出现 `proxy: connecting...`，没有启动新浏览器或新 Proxy，故没有本次新增进程需要清理。

