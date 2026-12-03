# WorkBuddy 额度与 Orca Bots：接入边界核对

2026-11-28。CC Switch 的 WorkBuddy 额度读取可以复用，但它没有把订阅额度转换成第三方模型 API。本机 WorkBuddy 的安装存在性已核实；当前 Orca 尚不能据此把 WorkBuddy 标为 Bots 可执行来源。本轮仅形成研究结论，没有新增可用 Agent、运行客户端、读取真实凭据或发起模型请求。

本研究承接 `docs/requirements.md` 的 R29，以及 2026-11-26 WorkBuddy 稳定性条目对 R29／R61／R82 的细化。目标是保留原能力并找到可验证的接入方式；不改变账号、权限、调度或模型授权规则。

## 结论与证据范围

额度、安装、认证和推理能力需要分别表达。额度成功只说明 WorkBuddy 当前登录身份能查询计费后端；安装了内置 CLI 也不能证明它能作为独立 ACP 进程完成认证和模型请求。

| 路径 | 本轮核实的能力 | 不能由此推出的能力 |
| --- | --- | --- |
| CC Switch WBIPC | WorkBuddy 主进程代当前账号查询套餐和积分 | 订阅 API Key、任意推理路径、任意模型权限 |
| 旧 Dravion WorkBuddyGateway | 已有回环 HTTP 任务执行、SSE 与回复归属处理源码 | 每次调用指定模型、完整 Bot 取消和权限交互 |
| 旧 codex-host WorkBuddy adapter | 独立 WorkBuddy CLI 的 ACP 适配源码，包含模型配置与会话语义 | 仅替换可执行路径就可用；私有引导是公开稳定 API |
| 当前 Orca CodeBuddy adapter | 独立 `codebuddy --acp`、CodeBuddy 账户目录与原生选项 | 自动发现或自动使用 WorkBuddy App 登录额度 |

旧源码以本仓提交 `c276d0b22a8afa28490083d9a300300216298abc` 为固定依据。迁移中的工作树已移除部分旧目录；下文的旧路径应通过 `git show <提交>:<路径>` 读取，不代表这些文件仍挂载在当前产品中。当前 `src/` 路径则指本轮工作树。

## CCS 额度来源已经核对

本轮通过 GitHub 只读连接器读取 `farion1231/cc-switch` 的固定提交 `721ca8e08c5233f41e9a79cc367d581ac1ec4bcd`。`src-tauri/src/services/workbuddy_account/quota.rs` 的返回 Git blob 为 `0a498f348ef42cf41aba338f1310c2d331bf90fe`，与 11 月 23 日研究记录一致。

该文件第 1–17、294–615 行说明并实现 WBIPC：发现文件为 `~/.workbuddy/wbipc/endpoint.json`，连接本地 socket，先校验服务端 HMAC 证明，再提交客户端证明；通过 `broker/GetPipe` 取得 `wb.request` 的 `http.fetch`。ticket 是本地握手材料，不能作为远程模型 API 凭据。

额度请求使用固定计费路径：个人汇总为 `/billing/meter/get-user-resource-summary`，企业汇总为 `/v2/billing/meter/get-enterprise-user-usage`，另有免费和付费套餐到期明细。上游限制当前运行中的登录账号，缓存五分钟；该模块没有推理请求或官方订阅模型发现接口。

同提交的 `src/components/providers/forms/WorkBuddyProviderForm.tsx` 第 153–166 行将官方登录卡保存为空配置，仅绑定 WorkBuddy 账号，不含接口地址、Key 或模型。本轮返回 blob 为 `95dbf983dfefc1d40e95de43c138b3b49fb44e89`。自定义 API 模型与官方登录账号不是同一配置。

旧 Dravion 已经完成 Node 适配，可以优先复用以下源码和测试，无需重新翻译 Rust 协议。源码保留 CC Switch MIT 许可及 Jason Young 版权；本轮没有复制产品代码。

| 固定旧提交中的路径 | 复用内容 |
| --- | --- |
| `apps/desktop-client/host/workbuddy-ipc.ts` | HMAC、帧大小与响应 ID 检查、固定路径、超时和安全错误 |
| `apps/desktop-client/host/workbuddy-quota.ts` | 身份白名单、账号范围哈希、查询前后身份核对、严格数值解析、缓存与失败退避 |
| `apps/desktop-client/host/LICENSE-cc-switch` | 复用时必须随代码保留的许可 |
| `apps/desktop-client/test/workbuddy-ipc.test.ts` | 假 socket 与协议失败用例 |
| `apps/desktop-client/test/workbuddy-quota.test.ts` | 额度解析、缓存和身份变化用例 |
| `apps/desktop-client/test/workbuddy-desktop.test.ts` | 宿主快照合并用例 |

移植时保留 Node 适配的严格校验，不照搬 CC Switch 完整账号管理器。后者还负责账号收录和切换；额度查询不需要复制登录文件、keyblob 或账号注册表。当前研究没有读取发现文件和账号文件，也没有连接真实 WBIPC。

## 当前 Orca 与本机安装的差距

当前 Orca 没有 WorkBuddy 执行身份。`src/shared/bot-types.ts:27` 的 `BOT_AGENTS` 含 `codebuddy`，不含 `workbuddy`；`src/shared/agent-launch/catalog/tui-agent-config.ts:54` 只检测 `codebuddy` 和 `cbc`。

`src/main/codebuddy/codebuddy-acp-launch-spec.ts:36` 固定使用 `command: 'codebuddy'` 与 `--acp`。同文件第 19 行将账户根设为 `.codebuddy`，第 45 行只补充 `.local/bin` 安装目录；第 57 行明确没有无会话模型发现，因为列模型会留下原生会话。

公共命令解析在 `src/main/acp/launch/acp-launch-command.ts:30`，顺序覆盖显式命令、受管安装及 PATH；存在性检测在 `src/main/agent-hooks/installation/local-agent-cli-presence.ts:206`。这些实现均没有将 WorkBuddy App 与它自带的 CLI 配对，也没有 WorkBuddy 产品目录、认证或精简包启动处理。

本轮只读取安装包的 Info.plist、package.json 和入口源码，并检查文件存在性。结果如下；没有运行 `codebuddy --version`、ACP、服务或任何聊天命令。

| 检查项 | 2026-11-28 结果 |
| --- | --- |
| App | `/Applications/WorkBuddy.app` |
| 应用版本与 bundle ID | `5.11.3`；`com.tencent.workbuddy.mac` |
| 内置 CLI 版本 | `2.176.0`，来自 `publishConfig.customPackage.version` |
| Electron 与 `cli/bin/codebuddy` | 均存在 |
| `cli/dist/codebuddy-lite-wb.mjs` | 存在 |
| `cli/dist/codebuddy-headless.js`、`cli/dist/codebuddy.js` | 均不存在 |
| 当前工具进程 PATH 的独立 `codebuddy` | 未找到；未读取或运行用户登录 shell 配置 |

内置 `cli/bin/codebuddy` 第 180–200、265–316 行给出明确分派：普通 `--acp` 进入 headless 分支；精简入口只有显式 `CODEBUDDY_FORCE_LITE_WB_BUNDLE` 才会加载。按本机文件布局，普通分支会尝试两个不存在的 bundle。**这是静态代码与文件存在性的结论，不是本轮启动失败实测。**

因此，把内置 `bin` 放进现有 CodeBuddy 搜索目录会产生错误可用性。即便修正精简分派，还必须处理正确产品身份、配置根、认证及就绪流程；本轮不能把应用已登录或额度可读作为这些环节通过的证明。

安装元数据摘要用于后续版本复核。以下仅为公开安装文件的 SHA-256，不含用户配置或凭据。

```text
Contents/Info.plist
50b16223c35457e679dd6564acddcf7faa1f9650c95d3f151bd438185108dcb0
Contents/Resources/app.asar.unpacked/cli/package.json
0920e68b14ea1315caec12d5dc7ce27096430bc7485a603d806fdb7bd1f27cd0
Contents/Resources/app.asar.unpacked/cli/bin/codebuddy
ff71babc403450c8e5e62242cdc4cc565223c86b8fe97a2a11121ac60377bdcd
```

## 执行入口和公开支持范围

本轮已实际读取官方 ACP、HTTP API 和 WorkBuddy 模型配置正文。ACP 与 HTTP 文档虽然可从 workbuddy.ai 域名访问，页面标题和正文描述的是 **CodeBuddy Code**；它们证明协议存在，不能独自证明 WorkBuddy Desktop 订阅与独立 CLI 账号权益相同。

官方 ACP 文档给出 `codebuddy --acp` 和编辑器集成方式，并介绍原生认证与会话扩展。官方 HTTP API 文档将 `/api/v1/*` 和 `/api/v1/acp` 标为公开接口，列出 `--serve`、异步 runs、SSE 与取消。请求使用安全请求头和密码认证；它是 Agent 服务接口，文档没有把它描述为可导出的订阅模型 API。[1][2]

WorkBuddy 官方模型配置页明确区分内置模型与用户接入的 API：模型可用性受版本、账号权益和服务配置影响；供应商预设不代表套餐已开通，普通 WorkBuddy 登录不代表 Token Plan API 调用授权。自定义服务仍需对应 API 凭据。[3]

旧 `platforms/desktop/Sources/RelayCore/WorkBuddyGateway.swift` 第 63–107 行提交 `/api/v1/runs`，正文只有消息、会话和超时，没有模型字段；第 198 行起读取 SSE。第 135–188 行通过进程环境寻找端口和密码，这个发现方式涉及真实运行凭据，本轮不执行，也不把它迁入仅做安装检测的路径。

旧 Gateway 可以作为任务请求、回复归属及防止重复发送的参考，但不能直接承诺完整 Bot 能力。当前公开 `/runs` 字段表同样未列单次模型参数；若需要模型选择和权限问答，应按当前服务实际声明的 ACP 能力实现并确认。取消还需要对接真实服务终止，不能只停止客户端等待。[2]

旧 `platforms/codex-host/packages/adapters/workbuddy/src/command.ts` 已处理 App 与 CLI 配对、WorkBuddy 配置根和 lite 发行；`workbuddy-adapter.ts` 复用 CodeBuddy ACP 语义。但 `credential-bootstrap.ts` 会调用应用私有原生 binding，并完成字段加密与 ready 引导。这部分不是 ACP 标准，本轮不调用、不迁入，也不关闭加密来绕过它。

旧集成文档 `platforms/codex-host/docs/harnesses/workbuddy/workbuddy-harness-integration.md` 第 34–69、77–109 行记录了这些兼容条件、原生模型选项和私有 owner runtime 边界。它是旧实现的设计与历史验证记录，不作为本机本轮已认证、已调用成功的证据。

## 最小适配范围与验证门槛

第一步可以做成可用的只读能力：检测安装并显示来源，再移植现有 WBIPC 额度读取。展示“已安装”“额度已读取”和“可执行”三个不同状态；本机这一发行的执行状态应为未验证或不支持当前启动方式，不自动新增可选 Bot Agent。

具体改动应复用当前统一宿主和读取入口：主进程保留发现路径、ticket、身份验证和缓存，渲染层只接收账号安全标识、读数、采样时间与错误码。手动刷新与可见刷新共用同一请求；失败保留旧值并标旧，不补零。账号范围必须含产品和企业上下文，不能按 `CodeBuddy` 展示名绑定 WorkBuddy 额度。

后续执行接入只有在公开启动或用户明确配置的本地服务可完成认证时才启用。可复用现有 ACP 连接、原生模型选项、权限和取消管线，但执行来源必须固定到相同产品与账号根；不能把独立 CodeBuddy 自动改名成 WorkBuddy，也不能把 WorkBuddy 的额度附到无关联 CodeBuddy 会话。

| 验证阶段 | 最小检查 | 可以报告的结果 |
| --- | --- | --- |
| 安装夹具 | 完整包、lite-only、缺失 CLI、不同 App 版本；显式命令优先 | 安装来源和兼容状态正确 |
| WBIPC 夹具 | HMAC 错误、超时、通知帧、个人与企业读数、切号与过期缓存 | 额度读取协议及失败路径通过 |
| ACP 夹具 | 认证失败、模型确认值、权限请求、取消、断线与恢复 | Orca 适配行为通过，不代表真实账号可用 |
| 原生无模型探测 | 公开方式启动后仅初始化与能力协商，退出并回收进程和端口 | 协议可连接；不等于模型或额度授权通过 |
| 独立受控调用 | 后续明确安排后，在独立会话发送一条合成请求并核对实际模型、身份和终态 | 才能宣称该来源可供 Bots 使用 |

本轮执行了源码核对与安装静态探测，未执行表中运行时验证。没有读真实 endpoint、登录文件、Keychain、进程环境、会话或用户日志，没有发送额度查询或模型请求，也没有创建调试浏览器、服务或后台进程。

## 可复现读取与来源

以下命令只读源码与安装包元数据，不运行 WorkBuddy。目标研究文件在写入前不存在，因此未覆盖已有文档；本轮仅新增本文件，公共需求、ADR 和报告由主任务统一维护。

```sh
git show c276d0b22a8afa28490083d9a300300216298abc:apps/desktop-client/host/workbuddy-ipc.ts
git show c276d0b22a8afa28490083d9a300300216298abc:apps/desktop-client/host/workbuddy-quota.ts
git show c276d0b22a8afa28490083d9a300300216298abc:platforms/desktop/Sources/RelayCore/WorkBuddyGateway.swift
git show c276d0b22a8afa28490083d9a300300216298abc:platforms/codex-host/packages/adapters/workbuddy/src/command.ts
rg -n 'codebuddy|workbuddy' src/main/codebuddy src/shared/bot-types.ts src/shared/agent-launch/catalog/tui-agent-config.ts
```

```python
from pathlib import Path
import json, plistlib

app = Path('/Applications/WorkBuddy.app')
cli = app / 'Contents/Resources/app.asar.unpacked/cli'
with (app / 'Contents/Info.plist').open('rb') as stream:
    info = plistlib.load(stream)
with (cli / 'package.json').open() as stream:
    package = json.load(stream)
print({
    'appVersion': info.get('CFBundleShortVersionString'),
    'bundleID': info.get('CFBundleIdentifier'),
    'cliVersion': package.get('publishConfig', {}).get('customPackage', {}).get('version'),
    'files': {name: (cli / name).is_file() for name in [
        'bin/codebuddy', 'dist/codebuddy-lite-wb.mjs',
        'dist/codebuddy-headless.js', 'dist/codebuddy.js'
    ]}
})
```

公开来源于 2026-11-28 读取。最初的网页工具未返回正文，终端抓取遇到 DNS 不可用；随后通过搜索连接器读到下列官方正文，通过 GitHub 连接器读到固定源码。失败访问没有被当作核实成功。

1. [CodeBuddy Code ACP 协议集成](https://www.workbuddy.ai/docs/zh/cli/acp)：快速开始与认证扩展。
2. [CodeBuddy Code HTTP API Beta](https://www.workbuddy.ai/docs/zh/cli/http-api)：API 分层、认证、Runs、ACP 和 Gateway 请求字段。
3. [WorkBuddy Model Configuration](https://www.workbuddy.ai/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Model-Configuration)：内置模型、API 凭据和套餐边界。
4. [CC Switch quota.rs 固定源码](https://github.com/farion1231/cc-switch/blob/721ca8e08c5233f41e9a79cc367d581ac1ec4bcd/src-tauri/src/services/workbuddy_account/quota.rs)：WBIPC 只读计费实现。
5. [CC Switch WorkBuddyProviderForm.tsx 固定源码](https://github.com/farion1231/cc-switch/blob/721ca8e08c5233f41e9a79cc367d581ac1ec4bcd/src/components/providers/forms/WorkBuddyProviderForm.tsx)：官方登录卡与自定义配置边界。
6. [先前 CCS 额度研究](2026-11-23-workbuddy-ccs-design.md)与[旧版稳定性报告](../reports/2026-11-26-workbuddy-doubao-stability.md)：仅用作历史实现与验证入口。
