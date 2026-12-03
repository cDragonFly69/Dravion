# Claude 账号管理与使用观察实施报告

日期：2026-11-17。范围：CA0–CA4，遵循 R96／ADR-070 的迁移方向。

## 1. 结论

账号管理、账号隔离和定时使用观察已接入迁移后的 Workspace 架构，界面与隔离执行验证通过。原生进程保留为系统能力适配，新增账号业务由 TypeScript 宿主维护。真实双账号登录、模型调用和正式安装替换尚未执行。

## 2. 做完了什么

**账号与明确选号。** 可以创建独立配置目录，或接入已有目录，编辑昵称和套餐来源，走官方登录、检测、退出、暂停与归档。Bot 和员工通过对应连接选账号；模型菜单显示昵称与脱敏身份，检测后自动读取该账号的模型配置。官方额度明确显示未知。

**身份、会话与停止。** 每次调用冻结账号及配置版本；A／B 续聊隔离，身份变化会暂停账号并使旧绑定失效。重复身份共享调用及认证占用。未知调用和未知登录不自动重放，停止要等实际进程回执；关闭宿主会取消并等待认证进程结束。

续接范围是 Workspace 创建且已记录账号归属的会话。接入已有配置目录保留其原文件；旧导入 session 缺少可靠账号归属时，不自动绑定为新账号的续聊，也未提供外部 CLI 全量历史导入。

**原工作流中的观察计划。** 计划默认关闭，使用用户提供的材料，默认每天最多一次、两轮、180 秒、七天到期复核。手动运行计入预算；同一触发持久去重。已有真实使用、无材料、重复材料、账号忙碌或错过时段均记录原因，排队超时和暂停显示“已跳过”。

**唯一业务写入入口。** Electron 按既有工作区权威标记选择宿主。迁移完成的目录使用 Workspace 数据库，原生进程以 `--system` 工作；未迁移目录维持旧路径，迁移中或标记损坏时明确失败。本功能没有修改真实数据的权威标记，也没有将账号业务双写到 RelayCore。

新增业务主要在 `apps/desktop-client/host/workspace-claude-*.ts`，契约在 `shared/claude-accounts.ts`，界面在 `renderer/ClaudeAccountsPanel.tsx`。具体文件与校验摘要见[文件快照](assets/2026-11-17-claude-accounts-implementation/source-files.json)。

## 3. 未完成与实际限制

**真实双账号与安装未验收。** 这次使用合成身份与隔离数据，没有用户在官方流程完成的两套真实登录，也没有替换日常应用。下一步真实验收需要在完成迁移的工作区，由用户登录两个本人账号，再各选一项小任务核对身份、续聊和用量；不能把本报告的合成结果当作实测成功。

**平台范围限定。** macOS 的构建和隔离入口已经验证；Windows 和服务器入口没有对应运行环境证据。迁移后的非 Mac 桌面入口会明确提示尚未接入，不回退到旧业务存储。本轮不包含网页自动使用实验。

**权限与用量有明确边界。** 观察计划不开放工具；普通订阅调用只支持既有读取、编辑、写入和 Bash 工具映射，未接入交互式写入审批及额外 MCP／技能桥。需要确认写入的角色仅开放读取；明确授予完整文件访问后才允许所选写工具。CLI 自定义扩展关闭，企业托管策略仍由官方 CLI 执行。

预算在排队前保守预约；即使随后跳过或启动前失败，也不自动退还这次额外任务额度。它限制 Dravion 派发次数，不代表上游请求数或精确 token 硬上限。未开始执行的排队取消不会被算作未报告用量的调用。

## 4. 证据

最终[验证摘要](assets/2026-11-17-claude-accounts-implementation/validation.json)保存命令、退出码和结论摘录。所有后端测试进程组均设置 60 秒硬超时，未调用真实模型。

| 验证 | 结果 | 证明范围 |
| --- | --- | --- |
| 仓库 `npm run verify` | 831 项通过，1 项跳过；Vitest 17.51 秒 | 边界、许可、架构清单、辅助脚本、类型及仓库回归；跳过项为显式启用才运行的 DeepSeek 在线验收 |
| 账号与相关工作流定向回归 | 7 文件、111 项通过，8.78 秒 | 账号隔离、身份变化、权限、进程停止、预算、幂等、迁移入口 |
| 账号界面回归 | 12 项通过，0.644 秒 | 命令参数、fixture 门控、未知登录确认、状态更新及跳过展示 |
| 桌面类型检查与构建 | 通过 | TypeScript、Vite 与 Electron 主进程可构建；未生成或替换正式签名安装包 |
| HTTP／真实浏览器冒烟 | 通过，合成模型调用 2 次 | 表单、A／B 目录、模型列表、默认关闭、执行、预算跳过与取消 |
| Electron／原生系统进程入口 | 通过 | Workspace 权威、账号页面、旧业务库未创建、退出清理 |

CLI 基线为本机官方 Claude Code **2.1.319**。仅执行版本、help 和全新目录的未登录状态检查，见[CLI 基线](assets/2026-11-17-claude-accounts-implementation/cli-baseline.json)。真实子进程边界测试使用本地离线 CLI 夹具，验证 UTF-8 分片、续接、延迟停止和进程组强制结束；不证明真实订阅可用。

架构清单首次检查提示过期，已使用仓库原脚本重新生成后通过。构建仍有既有大分块提示；仓库测试出现 Socket 监听器、Temporal 能力提示及 DSH 异常分支输出，最终无失败测试。构建文件摘要见[构建指纹](assets/2026-11-17-claude-accounts-implementation/build-fingerprints.json)。

以下截图来自真实浏览器渲染，账号、身份与回复均为合成数据。浅深色都已检查，截图证明页面和交互结果，不证明官方认证成功。完整冒烟断言见[界面记录](assets/2026-11-17-claude-accounts-implementation/ui-smoke.json)及 [Electron 记录](assets/2026-11-17-claude-accounts-implementation/electron-entry.json)。

![账号列表与详情，浅色](assets/2026-11-17-claude-accounts-implementation/accounts-light.png)

![观察计划运行、跳过和停止，深色](assets/2026-11-17-claude-accounts-implementation/care-dark.png)

另一组对应截图为[账号深色](assets/2026-11-17-claude-accounts-implementation/accounts-dark.png)、[计划浅色](assets/2026-11-17-claude-accounts-implementation/care-light.png)和 [Electron 启动](assets/2026-11-17-claude-accounts-implementation/electron-workspace-entry.png)。本次启动的验证浏览器及合成 CLI 已退出，隔离数据已清理。

## 5. 自己复核

前提是本仓库依赖已安装，使用项目要求的 Node.js 版本；浏览器冒烟需要本机 Chrome。Electron 冒烟还要求现有 macOS `DravionDesktopHost` Debug 产物支持 `--system`。下列命令不使用真实账号。

在仓库根目录执行测试，Python 对每个测试进程组设置独立 60 秒上限。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 - <<'PY'
import os, signal, subprocess
commands = [
    ['npm', 'run', 'verify'],
    ['npm', 'exec', '-w', '@dravion/desktop-client', '--', 'vitest', 'run', '--config', 'renderer/claude-accounts.vitest.config.ts'],
]
for command in commands:
    process = subprocess.Popen(command, start_new_session=True)
    try:
        code = process.wait(timeout=60)
    except subprocess.TimeoutExpired:
        os.killpg(process.pid, signal.SIGKILL)
        process.wait()
        raise SystemExit(124)
    if code:
        raise SystemExit(code)
PY
npm run typecheck -w @dravion/desktop-client
npm run build -w @dravion/desktop-client
npm exec -w @dravion/desktop-client -- tsx scripts/smoke-claude-accounts.ts
node apps/desktop-client/scripts/smoke-workspace-entry.mjs
```

已迁移工作区中，入口是“Dravion 功能 → 模型与连接 → Claude 账号”。新建观察计划保持关闭，先核对账号、绑定角色与真实材料，再由用户启用；宿主退出或机器休眠期间不承诺持续执行。

## 6. 参考与工作区状态

设计与验收依据集中在[实施方案](../design/2026-11-17-claude-accounts-and-care.md)、[CA 完成记录](../milestones/CA-claude-accounts.md)和[源码来源登记](../source-provenance.md)。迁移边界沿用 R96／ADR-070，没有新增第二套宿主权威。

代码保留在原分支 `desktop/scheduler-visuals`，未提交、未推送、未替换安装版。仓库原有及并行迁移中的改动均保留；文件快照注明共享文件不能全部归为本次新增。
