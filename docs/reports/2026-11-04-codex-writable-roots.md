# Codex 授权目录与续做启动故障修复报告

日期：2026-11-04
范围：R18、R29、R37、R43；桌面端 Codex 命令行启动、错误暂停与原任务恢复。

## 1. 一句话结论

目录传参和错误重试已修复，新版已安装。原任务成功启动并返回实际工作输出，随后遇到 Codex 服务端限流，应用已保留进度并自动续接。原有步骤和目录授权完整保留。

## 2. 做完了什么

**授权目录能正确传给 Codex。** 原问题来自 Dravion 生成的启动参数：JSON 把路径中的斜杠编码成 `\/`，Codex 按 TOML 解析失败后把整个数组当成字符串，最终报“expected a sequence”。

现在使用官方的 `--add-dir`，每个目录单独传递，支持新调用和原会话续接；原有目录授权和只读约束保持有效。

**配置错误一次暂停并显示原因。** 之前这种启动错误被归入普通执行失败，每个会话重试后又换新会话，持续碰到同一错误。现在执行器保留配置错误类型，调度器在所有重试之前暂停，保留原会话、已完成步骤和诊断；不写入模型不可用记录。

**配置检查保留具体诊断。** 读取 Codex MCP 配置失败时会显示退出码与经现有遮密处理的错误；返回内容不是合法服务列表时也明确停止。错误分类覆盖本机两个 Codex 版本的配置加载诊断，并区分已经启动会话之后的工具错误。

**原任务已成功启动。** 正常退出旧版并启动新版后，通过应用“继续”恢复了“Codex 接手续做任务移交功能”。21:21 收到真实工作说明，开始处理原来的“基线与隔离验证入口”子任务。7 个步骤、5 个授权目录和原模型均保留。

## 3. 没做完什么

原业务任务尚未完成。恢复后 Codex 返回服务端 `429 Too Many Requests`，应用按原有策略暂停并自动续接。21:27:14 最后核对时又处于执行中；后续进度仍取决于服务端是否接受请求，目前不需要再次修改本地目录配置。

## 4. 证据

本轮自动验证使用临时存储和本地命令行夹具，不调用模型。真实 CLI 检查只验证配置解析与参数语法，真实业务执行另行记录。

[验证摘要](assets/2026-11-04-codex-writable-roots/verification.txt)保存测试结论、签名、构建与源码校验和；[CLI 解析证据](assets/2026-11-04-codex-writable-roots/cli-parsing.txt)保存两个本机版本的复现结果，使用合成目录且不含用户配置内容。

[真实恢复记录](assets/2026-11-04-codex-writable-roots/recovery.txt)记录了正常重启、原任务恢复、运行中参数核对和首条实际工作输出的时间。本轮验收覆盖启动故障修复与恢复执行；原业务任务的最终结果由该任务后续的执行记录给出。

- 新增 6 项回归测试、共 13 组场景，覆盖特殊字符目录、新调用和续接、三个只读阶段、两类配置诊断、错误 MCP 输出、运行期错误分类，以及暂停后续做。针对性测试通过，用时 5.218 秒；修改前的目录测试在新调用和续接两组均失败。
- 原生全量测试：RelayCore 322 项／28 套件通过，用时 27.077 秒；RelaySession 12 项／3 套件通过，用时 0.011 秒。测试进程组硬上限为 60 秒。
- 根目录验证：边界、许可、类型检查及 231 项／28 文件测试通过，整次验证用时 17.36 秒。
- 真实 Codex `0.166.0-alpha.6` 与 `0.166.0` 均复现旧参数的类型错误；新调用与续接均接受逐个传入的目录参数。检查没有改写配置文件，也没有调用模型。

发布包版本为 1.1.0，构建号为 `20261104211220`，严格签名校验通过。主程序 SHA-256 为 `1570659c7304da97228f61f6f42bc5ea752d0780b65ceb6051233ebe0e7dff1c`。

完整构建与测试日志位于 `platforms/desktop/.build/codex-writable-roots-*.log` 和 `platforms/desktop/.build/native-tests.log`，随构建目录清理。仓库内证据仅保留验证结论，没有复制用户数据库、配置、凭据或完整运行日志。

## 6. 怎么自己复核

在安装了 Xcode、Python 3、Node.js 且已准备本仓库依赖的 macOS 上，运行下面的验证。原生测试脚本会先构建，再给测试进程组施加 60 秒硬上限。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
cd /Users/dragonfly/codeproject/Dravion
npm run verify
```

在应用中打开原任务，可从执行记录查看恢复后的调用。启动参数问题修正后，继续会保留已有步骤；将来若遇到明确的配置加载错误，应只暂停一次并显示具体诊断。

## 7. 参考

实现与验证复用现有执行器、调度器、进程管道及场景测试框架，没有导入第三方源码。改动保留在已有分支 `desktop/scheduler-visuals`，未提交、未推送。

- [桌面端完成记录](../milestones/D-desktop-client.md)与[调度不变量](../../platforms/desktop/IMPLEMENTATION.md)。
- [执行器参数与错误分类](../../platforms/desktop/Sources/RelayCore/Providers.swift)、[调度器暂停处理](../../platforms/desktop/Sources/RelayCore/Scheduler.swift)、[回归测试](../../platforms/desktop/Tests/RelayCoreTests/CodexCLITests.swift)。
- [Codex CLI 官方参数](https://learn.chatgpt.com/docs/cli/reference)与[TOML 配置覆盖规则](https://learn.chatgpt.com/docs/config-file/config-advanced)。
