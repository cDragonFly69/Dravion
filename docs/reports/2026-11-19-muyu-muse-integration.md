# Muyu 账号与翻译、Muse 竖栏接入报告

日期：2026-11-19。范围：CA、U、DSH 的本机增量。状态：开发实现与隔离验收完成。

## 1. 结论

分析工具已经安装并实际使用，账号登录、私聊与群聊双向翻译及窄竖栏的开发实现与隔离验收完成。真实账号、在线翻译质量、正式安装包与跨平台实机尚未验收。

## 2. 做完了什么

**工具先安装，再分析。** Craft Anything 0.6.1 已安装到本机，并执行 doctor 及两次静态应用图分析；REA 6.8.0 检查 Muyu／Muse、提取 Muyu ASAR，并用于原生界面观察。这是开发期使用，没有将通用外部 MCP 安装器扩进 Dravion 员工系统。

**账号沿用现有身份。** Claude 多账号继续使用既有独立目录、官方 CLI 和 Workspace 账号档案，补充可见的官方登录链接。Codex 设备登录接到所选执行器和对应配置目录，提供状态和取消入口；登录、模型调用与额度分别表达。

**翻译由用户开启。** 默认关闭；用户选择 Claude 订阅或本地 DSH 员工后，输入先生成预览，采用后再发送。采用后的草稿在重载和网络失败重试时仍保留原文关联；本次打开界面后完成的回复可自动翻译，历史回复需手动触发，均能切回原文。

私聊与群聊复用同一翻译组件和服务，缓存按原文、会话、用途、语言、员工和执行身份版本区分。代码、识别到的路径与链接、提及和附件标记逐字恢复；保护标记缺失或重复会失败。译文沿用原消息渲染器，附件路径通过静态结构审查与聊天回归核对；本轮没有带附件翻译的浏览器用例。

翻译通过原 Workspace 队列执行并关闭工具，使用所选员工的连接和模型。单次最多 120 秒，模型策略更短时服从更短上限；排队可取消，未知调用须显式核实后解除，不能自动重放。成功调用同步更新账号最近成功时间，调用记录与会话归属保持原有隔离。

**竖栏复用现有入口。** 导航借鉴 Muse 的深色窄竖栏与轻量反馈，继续使用 Dravion 的私人助手、员工、项目群及深链。并行任务的员工状态、显式交接和额度功能保留。动画时间和曲线是本轮设计，没有声称量取或精确复刻 Muse。

账号与翻译代码位于 `apps/desktop-client/host/workspace-claude-accounts.ts`、`apps/desktop-client/host/workspace-codex-auth.ts` 和 `apps/desktop-client/host/workspace-translation.ts`。原生登录适配位于 `apps/desktop-client/native/Sources/DravionDesktopHost/CodexAuthentication.swift`。

界面复用现有账号面板，并增加 `apps/desktop-client/renderer/CodexLoginPanel.tsx`、`apps/desktop-client/renderer/translation.tsx` 和 `apps/desktop-client/renderer/MuseActivityRail.tsx`。

## 3. 未完成与范围限制

**真实登录和正式安装未进行。** 本轮没有操作真实 Claude／Codex 账号，也没有替换日常应用。CA4 的双账号登录、续聊与真实调用仍待用户在官方流程完成对应授权后单独核对；已有登录检测或合成测试不能代替这一结果。

**分析范围有限。** Muyu 的目录检查和静态图均有覆盖限制，Craft 因限额未读 1,130 个已列文件，并丢弃超过上限的图节点。Muse 的 Craft 分析只覆盖 hatch 页面，不能证明完整原生应用行为；界面借鉴另来自本机观察。

**平台与质量仍需对应环境。** 验证使用合成模型响应，尚无真实模型翻译质量证据；Windows／Linux 与正式包需要各自安装运行后验收，当前结果只覆盖本机开发构建。继续这些验收需官方账号授权、明确的真实调用范围和对应平台环境。

Craft doctor 的 MCP 自检成功只说明工具自身可运行，不代表 Dravion 员工已经接入；通用外部工具安装不在本批实施范围。官方网页查询未取得可用正文，直接请求返回 403；登录参数依据本机官方二进制与 help，没有宣称最新在线文档已核实。

## 4. 证据

永久材料保留脱敏摘要、目标指纹、验证结论和合成数据截图，见[最终验证记录](assets/2026-11-19-muyu-muse-integration/final-validation.json)、[工具安装与分析摘录](assets/2026-11-19-muyu-muse-integration/tool-analysis-summary.json)及[浏览器验收记录](assets/2026-11-19-muyu-muse-integration/ui-smoke.json)。[首轮摘录](assets/2026-11-19-muyu-muse-integration/preliminary-validation.json)仅保留历史结果；未复制完整窗口 JSON、账号数据、Muyu／Muse 私有源码或 ASAR。

浏览器验收使用真实 Chrome、HTTP、Workspace、SQLite 和渲染器，CLI／系统端口与模型响应为合成数据，共 6 次合成调用、0 次真实模型调用，没有页面异常。账号检查覆盖两个 Claude 目录、官方链接与取消，以及 Codex 设备码与状态刷新。

私聊验证了输入预览、采用后重载、网络失败重试和回复原文切换；群聊验证了预览、采用、发送与完成回复译文显示。导航另验证键盘操作、延迟提示、减少动态与窄屏隐藏，没有把私聊用例重复算作群聊验收。

![Claude 账号与官方登录入口](assets/2026-11-19-muyu-muse-integration/claude-accounts.png)

![输入翻译预览](assets/2026-11-19-muyu-muse-integration/translation-preview.png)

其他窗口证据包括 [Codex 设备登录](assets/2026-11-19-muyu-muse-integration/codex-device-login.png)、[网络失败后的原文关联](assets/2026-11-19-muyu-muse-integration/translation-failed-send.png)、[私聊译文](assets/2026-11-19-muyu-muse-integration/translation-chat.png)及[群聊译文](assets/2026-11-19-muyu-muse-integration/translation-group.png)。导航另留[深色界面](assets/2026-11-19-muyu-muse-integration/translation-dark.png)、[悬浮提示](assets/2026-11-19-muyu-muse-integration/navigation-tooltip.png)与 [Muse 竖栏参考](assets/2026-11-19-muyu-muse-integration/muse-nav-reference.png)。产品截图对应记录中的构建指纹，不代表已安装版本。

| 检查 | 结果 | 证明范围 |
| --- | --- | --- |
| 账号、登录与翻译 TypeScript 专项 | 4 文件、51 项通过，7.42 秒 | 最终实现的账号、登录与翻译边界 |
| 草稿恢复专项 | 26 项通过 | 采用译文后的草稿与重试关联 |
| DSH 宿主专项 | 7 项通过，1.90 秒 | 本地 DSH 调用适配 |
| 固定 DSH 运行时专项 | 11 项通过，2.248 秒 | 合成模型下翻译工具目录为空、伪造工具调用被拒等边界 |
| 原生 Codex 登录专项 | 2 项通过，0.588 秒 | 真实合成子进程的执行器、配置目录、设备码、登录保留、退出与取消 |
| 聊天回归 | 18 文件、354 项通过，测试 2.21 秒 | 共享聊天与消息行为回归；进程总计 2.700 秒 |
| 全仓验证 | 91 文件通过、2 文件跳过；1,152 项通过、6 项跳过 | 边界、类型和测试；测试 15.72 秒，全流程 20.107 秒 |
| 桌面类型检查 | 退出码 0，1.643 秒 | 当前 TypeScript 构建契约 |
| 独立 UI／Electron 宿主构建 | 退出码 0；UI 全流程 16.918 秒，宿主 0.357 秒 | 开发构建；不是签名安装包 |
| 原生 Debug 构建 | 通过，最终日志显示 6.42 秒 | 原生宿主与测试包可构建；不证明真实设备登录 |

各组覆盖重叠，不相加为独立总数。全仓验证受进程组 60 秒硬上限约束；增量曾使架构清单过期，执行 `npm run architecture:snapshot` 后完整验证通过，最后一轮清单检查直接通过。永久记录区分已保存的准确命令与历史测试的等价复现命令，没有补造原执行包装器。

并行构建曾更新共享渲染产物，最终改用独立目录重建并重新验收，浏览器进程 15.305 秒退出成功。183 个 HTML／JS／CSS 文件在验收前后指纹一致，关键 UI 源码在构建前后及最终核对时一致。长日志与构建位于 `apps/desktop-client/.build/muyu-muse/`，随构建目录清理；永久记录保留结果与指纹。

本轮代理进程已结束，smoke／Playwright Chrome 无残留，临时夹具目录为空；用户原有 Muse 窗口继续保留。旧失败截图移回构建目录，没有列为本轮通过证据。

Craft ZIP SHA-256 为 `ddbae05f52a5526e149f656b0b44cf73a60ad9ec0a33d718f330bf231b988c2f`，本地复算与执行会话记录的官方值一致。Muyu 被分析 ASAR 的 SHA-256 为 `13aa70be8610e4f3fc4a368b280fe215cb6a702bfcf09fc5d26644b3a99c12f2`；它限定本次调查对象，不表示完整内容已读或其账号功能已实测。

## 5. 自己复核

本机已安装 Craft CLI，可直接检查版本与工具自检。doctor 会检查可选引擎和客户端注册状态，不会代替官方账号登录；可选引擎缺失不等于本轮静态分析失败。

```sh
/Users/dragonfly/.local/bin/craft-anything-cli --version
/Users/dragonfly/.local/bin/craft-anything-cli doctor
```

产品复核需要本次源码、已安装的仓库依赖（含 Playwright）、Python 3 和 Google Chrome。先构建独立渲染目录，再执行浏览器验收与全仓验证；下列包装器对后两项使用 60 秒进程组硬上限。浏览器脚本创建并清理合成夹具，不需要真实凭据；复核截图与记录写入 `.build/muyu-muse/recheck`，本次永久证据保留。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run build:ui --workspace @dravion/desktop-client -- --outDir .build/muyu-muse/renderer
DRAVION_SMOKE_RENDERER=/Users/dragonfly/codeproject/Dravion/apps/desktop-client/.build/muyu-muse/renderer DRAVION_SMOKE_OUTPUT=/Users/dragonfly/codeproject/Dravion/apps/desktop-client/.build/muyu-muse/recheck python3 - <<'PY'
import os
import signal
import subprocess

commands = [
    ["npx", "tsx", "apps/desktop-client/scripts/smoke-muyu-muse.ts"],
    ["npm", "run", "verify"],
]
for command in commands:
    process = subprocess.Popen(command, start_new_session=True)
    try:
        result = process.wait(timeout=60)
    except subprocess.TimeoutExpired:
        os.killpg(process.pid, signal.SIGKILL)
        process.wait()
        raise SystemExit(f"60 秒超时：{command}")
    if result:
        raise SystemExit(result)
PY
```

其他专项命令、环境与退出码保存在[最终验证记录](assets/2026-11-19-muyu-muse-integration/final-validation.json)。当前开发结果尚未覆盖到日常安装包，不应把打开现有应用当成本轮代码的验收。

## 6. 参考

本批按现有需求和唯一宿主实施，来源登记区分工具安装、行为参考与产品代码复用。以下记录保留对应的范围和证据性质。

- [本轮需求细化](../requirements.md)、[源码与参考来源](../source-provenance.md)。
- [CA 官方登录链接记录](../milestones/CA-claude-accounts.md#muyu-official-login-20261119)。
- [U 账号、翻译与竖栏记录](../milestones/U-universal-desktop.md#muyu-muse-integration-20261119)。
- [DSH Workspace 接入记录](../milestones/DSH-local-first.md#muyu-muse-workspace-20261119)。
- [已有 REA／Craft 接入调研](../research/rea-craft-anything-2026-11-14.md)、[Claude 账号原实施报告](2026-11-17-claude-accounts-implementation.md)。

本轮保留 `desktop/scheduler-visuals` 分支及共享工作区已有改动，没有提交、推送或改写其他任务的交付记录。
