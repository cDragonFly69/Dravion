# 六个 Agent 项目对 Dravion 的质量改进调研报告

日期：2026-11-03
范围：T3 Code、Lancer 上游及用户 fork、Orca、HiFox、Codeg、EvoFlow；对照 Dravion 当前 E／H／Q 与自动化实现
结论：六项目调研与规范修订已完成，改进顺序和验收方法已有文档，产品代码未修改。

## 1. 一句话结论

Dravion 已有多数基础能力，最值得补强的是能力门控、重启后的派发对账和交付证据完整性。EvoFlow 已独立纳入，重点是让现有值班与目标控制在故障、预算和真实任务下更可靠。

## 2. 做完了什么

**六家都有源码或官网依据。** 每项结论区分实现、测试源码和产品自述，说明值得借什么、Dravion 已有什么，以及怎样验收。Lancer 同时核对上游和用户 fork。完整内容见[六项目研究](../research/agent-workspaces-quality-2026-11-03.md)。

**给出了可执行的改进顺序。** 先补执行器能力与权限门控，再解决倡议批准、任务创建和关联回写之间的崩溃窗口；之后补快照覆盖、分支回执、脚本更新与会话转移。每项均映射现有需求、阶段、影响文件和测试场景。

**修正了会误导后续实现的规范。** [Q 文档](../milestones/Q-executor-capability-and-module-trust.md)删除了提示词代替强制只读、未知用量计零、能力为假却执行中断重开等条款，补入存量脚本迁移。旧研究增加了当前复核入口，来源登记固定到提交。

EvoFlow 的当前控制器会在步数或时间超限时写 completed，这不能照搬为 Dravion 的 verified 成功。Orca 的维护脚本清的是缓存，不能用来证明自动删除闲置工作树。两处均已明确纠正。

## 3. 没做完什么

本次研究任务已完成，产品实现与真实应用验收不属于本轮范围。Q 的新增契约、倡议派发恢复修复和其余建议均未编码；它们仍由现有 E／H／Q 阶段承接，没有因写完研究而标为完成。

没有运行上游应用、真实模型、真实窗口点击、实际 kill/restart 或平台到 Mac 的完整部署链路。当前证据是源码核查和 Dravion 基线测试，不能证明这些场景已通过；后续实施须执行研究中列出的故障注入和真实任务验收。

HiFox 未提供本轮可审查的公开源码，私有化商业条款也未核实，相关结论限于官网描述。这不阻塞本次交付，无需你补充权限或再次确认。

## 4. 证据

永久证据已保存到本报告同名 assets 目录，不依赖临时缓存才能理解结论。源码证据只保存路径、版本、哈希和分析，没有复制 EvoFlow 或其他上游源码。

| 证据 | 内容与证明范围 |
| --- | --- |
| [来源清单](assets/2026-11-03-agent-workspaces-quality/sources.json) | 68 个固定提交文件，与 Git blob 核对；证明所读版本，不代表上游运行通过 |
| [Lancer fork 比较](assets/2026-11-03-agent-workspaces-quality/lancer-fork-comparison.json) | 文件内容差异 10 项，六个关键机制文件相同；本机所查文件干净 |
| [Dravion 基线](assets/2026-11-03-agent-workspaces-quality/dravion-baseline.json) | 当前 HEAD、分支及 29 个关键文件哈希；说明既有未提交改动参与测试 |
| [验证记录](assets/2026-11-03-agent-workspaces-quality/validation.json) | 命令、环境、退出码、测试名、耗时与输出哈希；仅覆盖现有测试范围 |
| [HiFox 官网记录](assets/2026-11-03-agent-workspaces-quality/hifox-evidence.json) | 访问日期、两份官网描述及未核实边界 |

平台 `npm run verify` 通过边界、许可证、类型检查与测试：20 个测试文件，163 项测试通过，总耗时 23.582 秒。桌面六个套件报告 60 项，59 项执行通过，1 项界面夹具生成用例跳过；测试耗时 5.148 秒，构建与测试命令合计 11.565 秒。

原始长日志只用于本轮排查，位于临时目录 `/tmp/dravion-agent-workspaces-20261103.zt79Ok/` 的 `npm-verify.log` 和 `native-research-check.log`，随临时目录清理。永久验证记录已保留结论、全部原生通过用例名与输出哈希。

## 6. 怎么自己复核

先打开研究第 2 节核对当前基线，第 3.6 节看 EvoFlow，第 4 节看实施顺序和验收。需要逐项追查时，来源清单中的链接均指向完整提交 SHA，避免 main 更新后证据漂移。

重跑测试需要当前仓库工作区、按锁文件安装的 Node／npm 依赖，以及 macOS 完整 Xcode 工具链。以下命令从仓库根目录执行；两个测试进程均硬限时 60 秒，原生构建单独计时。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 - <<'PY'
import os
import signal
import subprocess

test_env = dict(os.environ)
test_env['DEVELOPER_DIR'] = '/Applications/Xcode.app/Contents/Developer'

def run_checked(command, directory, seconds=None):
    process = subprocess.Popen(command, cwd=directory, env=test_env,
                               start_new_session=True)
    try:
        code = process.wait(timeout=seconds)
    except subprocess.TimeoutExpired:
        os.killpg(process.pid, signal.SIGKILL)
        process.wait()
        raise SystemExit(f'超过 {seconds} 秒：{command}')
    if code:
        raise SystemExit(code)

run_checked(['npm', 'run', 'verify'], '.', 60)
run_checked(['swift', 'build', '--build-tests', '--disable-sandbox'],
            'platforms/desktop')
run_checked(['swift', 'test', '--skip-build', '--disable-sandbox', '--filter',
             'ScenarioTests|ReconcileTests|ToolAllowlistTests|GoalTests|DutyTests|WorkforceTests'],
            'platforms/desktop', 60)
PY
```

工作区后来若有改动，测试数量或结果可能变化；先比对基线文件哈希，不能把不同源码的结果当作同一轮证据。

## 7. 参考

本轮调研完成记录在 [Q 文档第 15 节](../milestones/Q-executor-capability-and-module-trust.md#15-调研完成记录2026-11-03)，产品实施范围仍以 [E 阶段](../milestones/E-digital-workforce.md)、[H 阶段](../milestones/H-autonomous-employees.md)和[需求文档](../requirements.md)为准。许可与复用状态见[来源登记](../source-provenance.md)，EvoFlow 继续遵循 [ADR-040](../decisions.md)。

本轮仅新增或修订文档和研究证据，保留所有既有工作区改动。没有切换分支、提交或推送。
