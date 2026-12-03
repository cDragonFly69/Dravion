# Codex 服务商续聊的隔离协议证据

本证据确认原生服务商检查的顺序，以及给本次进程指定原服务商后能够续接同一个线程。它不证明员工已经执行任务，也不证明模型、浏览器或媒体工具可用。

## 验证范围

本机桌面优先二进制为 `codex-cli 0.167.0-alpha.4.1`，Homebrew 二进制为 `codex-cli 0.167.0`。两个版本各运行 8 项协议用例，16 项全部通过，全部子进程退出码为 0。

脚本为每个用例创建独立临时 `CODEX_HOME`，只写人工构造的 `session_meta` JSONL，不读取或复制用户的配置、聊天、凭据和数据库。模型服务地址固定为本机不可用端口；全程不发送 `turn/start`，结束时回收进程和临时目录。

## 已确认的差异

新建线程接受配置覆盖；续聊先检查 app-server 当前服务商，单靠线程参数无法越过该检查。

| 场景 | 返回 |
| --- | --- |
| 新建，没有覆盖 | `openai` |
| 新建，`config.model_provider=fixture_old` | `fixture_old` |
| 新建，顶层 `modelProvider=fixture_old` | `fixture_old` |
| server 为 `openai`，续旧 `fixture_old` 线程，没有覆盖 | `modelProviderMismatch` |
| 同上，仅 `config.model_provider=fixture_old` | `modelProviderMismatch` |
| 同上，仅顶层 `modelProvider=fixture_old` | `modelProviderMismatch` |
| 同上，仅顶层 `modelProvider=openai` | `modelProviderMismatch` |
| 启动 server 加 `-c model_provider="fixture_old"`，再续旧线程 | 返回 `fixture_old`，线程 ID 保持一致 |

每项都先读取 `config/read(includeLayers:false)` 和 `thread/read(includeTurns:false)`，确认当前与原线程服务商。所有用例的临时配置文件仍保持 `openai`，进程覆盖没有写回该文件。

## 复现

在仓库根目录执行以下命令。两个二进制须已安装，不需要账号、密钥或模型调用；如版本变更导致行为不同，脚本会明确失败。

```sh
python3 docs/reports/assets/2026-11-14-learning-robustness/provider-native-probe.py \
  --binary /Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex \
  --binary /opt/homebrew/bin/codex \
  --output docs/reports/assets/2026-11-14-learning-robustness/provider-native-summary.json
```

逐项方法序列、服务商标识及退出码保存在同目录 `provider-native-summary.json`。原生配置值、错误原文、凭据、用户线程 ID 和消息正文不进入摘要。

## 应用层验证边界

`CodexSessionProviderTests.swift` 使用本地 JSONL 对端验证应用预检器的消息顺序、原服务商解析、内置 `openai`、显式服务商冲突、无效与缺失配置、原生错误遮密及无推理边界。该子任务仅做 Swift 语法解析，应用层测试由主线程统一构建执行，不能把原生协议的 16 项结果代替 Swift 测试结果。
